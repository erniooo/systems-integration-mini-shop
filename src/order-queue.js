import amqp from "amqplib";

const requestQueue = "erp-orders-request";
const responseQueue = "erp-orders-response";
const unavailable = () => Object.assign(new Error("Die Bestellwarteschlange ist vorübergehend nicht verfügbar."), { status: 503 });

export function createOrderQueue({ url, replyTimeout = 8000, connect = amqp.connect }) {
  const pending = new Map();
  let opening;
  let inUse;

  function settle(id, error, result) {
    const request = pending.get(id);
    if (!request) return;
    pending.delete(id);
    clearTimeout(request.timer);
    if (error) request.reject(error);
    else request.resolve(result);
  }

  function receive(channel, message) {
    if (!message) return;
    let reply;
    try { reply = JSON.parse(message.content.toString()); } catch { reply = null; }
    const id = message.properties.headers?.ShopOrderId ?? message.properties.correlationId ?? reply?.ID;
    const status = Number(message.properties.headers?.ShopOrderStatus || 201);
    if (pending.has(id)) {
      if (status >= 400) {
        const invalid = [400, 409, 422].includes(status);
        const error = invalid ? Object.assign(new Error("Das ERP konnte die Bestellung nicht verarbeiten. Bitte Bestellung und Bestand prüfen."), { status: 422 }) : unavailable();
        settle(id, error);
      } else if (reply?.ID === id && Number.isSafeInteger(reply.orderID)) {
        settle(id, null, reply);
      } else {
        settle(id, Object.assign(new Error("Das ERP hat keine gültige Bestellbestätigung geliefert."), { status: 502 }));
      }
    }
    channel.ack(message);
  }

  async function open() {
    const connection = await connect(url, { timeout: 3000 });
    let channel;
    function lost() {
      if (inUse?.connection !== connection) return;
      inUse = undefined;
      for (const id of pending.keys()) settle(id, unavailable());
      void connection.close().catch(() => {});
    }
    connection.on("error", lost);
    connection.on("close", lost);
    try {
      channel = await connection.createConfirmChannel();
      channel.on("error", lost);
      channel.on("close", lost);
      channel.on("return", (message) => settle(message.properties.correlationId, unavailable()));
      await channel.assertQueue(requestQueue, { durable: true });
      await channel.assertQueue(responseQueue, { durable: true });
      await channel.consume(responseQueue, (message) => {
        if (message) receive(channel, message);
        else lost();
      }, { exclusive: true });
      inUse = { connection, channel };
      return channel;
    } catch (error) {
      await connection.close().catch(() => {});
      throw error;
    }
  }

  async function submitOrder(order) {
    let channel;
    try {
      channel = inUse?.channel ?? await (opening ??= open().finally(() => { opening = undefined; }));
    } catch {
      throw unavailable();
    }
    if (pending.has(order.ID)) return pending.get(order.ID).result;
    const request = {};
    request.result = new Promise((resolve, reject) => {
      request.resolve = resolve;
      request.reject = reject;
      request.timer = setTimeout(() => settle(order.ID, unavailable()), replyTimeout);
    });
    pending.set(order.ID, request);
    try {
      channel.sendToQueue(requestQueue, Buffer.from(JSON.stringify(order)), {
        contentType: "application/json", correlationId: order.ID,
        headers: { ShopOrderId: order.ID }, mandatory: true, persistent: true,
      }, (error) => { if (error) settle(order.ID, unavailable()); });
    } catch {
      settle(order.ID, unavailable());
    }
    return request.result;
  }

  return {
    submitOrder,
    async close() {
      await opening?.catch(() => {});
      if (inUse) await inUse.connection.close().catch(() => {});
    },
  };
}

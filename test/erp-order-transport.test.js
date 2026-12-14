import assert from "node:assert/strict";
import test from "node:test";
import { createErpClient } from "../src/erp-client.js";

test("the ERP client sends new orders through the configured message transport", async () => {
  const order = { ID: "00000000-0000-4000-8000-000000000001", items: [] };
  const reply = { ...order, orderID: 42 };
  const erp = createErpClient({
    url: "http://127.0.0.1:1",
    username: "test",
    password: "test",
    timeout: 50,
    async submitOrder(message) {
      assert.deepEqual(message, order);
      return reply;
    },
  });

  assert.deepEqual(await erp.createOrder(order), reply);
});

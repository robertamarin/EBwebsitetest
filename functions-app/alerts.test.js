const assert = require("node:assert/strict");
const test = require("node:test");
const { deviceId, isAdmin, messagesFor, push, readAlert, readDevice } = require("./alerts");
const tok = (n) => `ExponentPushToken[abcdefghij${n}]`;

test("only real phone tokens and plain yes or no are stored", () => {
  assert.deepEqual(readDevice({ token: tok(1), events: true, news: false, extra: "x" }), { token: tok(1), events: true, news: false });
  for (const bad of [null, {}, { token: "x", events: true, news: true }, { token: tok(1), events: "yes", news: true }]) assert.equal(readDevice(bad), null);
  assert.equal(deviceId(tok(1)), deviceId(tok(1)));
  assert.notEqual(deviceId(tok(1)), deviceId(tok(2)));
});
test("only listed admins may send", () => {
  assert.equal(isAdmin("Me@Example.com", "a@b.co, me@example.com"), true);
  for (const [e, l] of [["x@y.z", "me@example.com"], ["", ""], [undefined, "a@b.co"], ["a@b.co", ""]]) assert.equal(isAdmin(e, l), false);
});
test("alerts need words and a safe link", () => {
  assert.ok(readAlert({ title: " ", body: "x" }).error);
  assert.ok(readAlert({ title: "a", body: "b", link: "javascript:1" }).error);
  assert.deepEqual(readAlert({ title: "a", body: " b ", kind: "odd" }).alert, { title: "a", body: "b", link: "", kind: "news", eventId: "" });
});
test("an event alert opens that event, news opens Updates", () => {
  assert.equal(messagesFor({ title: "a", body: "b", eventId: "e1" }, [tok(1)])[0].data.to, "/event/e1");
  assert.equal(messagesFor({ title: "a", body: "b", eventId: "" }, [tok(1)])[0].data.to, "/updates");
});
test("sends in hundreds, drops gone phones, survives a failed group", async () => {
  const sizes = [];
  const post = async (_, o) => {
    const g = JSON.parse(o.body); sizes.push(g.length);
    if (sizes.length === 2) throw new Error("network");
    return { ok: true, status: 200, json: async () => ({ data: g.map((m, i) => (i === 0 ? { status: "error", message: "x", details: { error: "DeviceNotRegistered" } } : { status: "ok" })) }) };
  };
  const r = await push(messagesFor({ title: "a", body: "b" }, Array.from({ length: 250 }, (_, i) => tok(i))), post);
  assert.deepEqual(sizes, [100, 100, 50]);
  assert.deepEqual([r.sent, r.failed, r.gone], [148, 102, [tok(0), tok(200)]]);
});

import { readConfig } from "../src/config";
const uri = "mongodb://127.0.0.1:27017/eventora";
test("defaults to development on port 5000", () => {
  expect(readConfig({ MONGODB_URI: uri })).toEqual({
    uri,
    port: 5000,
    mode: "development",
  });
});
test("accepts explicit production settings", () => {
  const atlas = "mongodb+srv://example.invalid/eventora";
  expect(
    readConfig({ MONGODB_URI: atlas, NODE_ENV: "production", PORT: "8080" }),
  ).toEqual({ uri: atlas, port: 8080, mode: "production" });
});
test.each([
  {},
  { MONGODB_URI: "https://example.invalid" },
  { MONGODB_URI: "mongodb://" },
  { MONGODB_URI: uri, PORT: "65536" },
  { MONGODB_URI: uri, PORT: "0" },
  { MONGODB_URI: uri, NODE_ENV: "typo" },
])("rejects invalid configuration without printing values %#", (env) => {
  expect(() => readConfig(env)).toThrow("Invalid server configuration");
});

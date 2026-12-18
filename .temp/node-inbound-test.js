const net = require("net");
const { execFileSync } = require("child_process");
const srv = net.createServer((s) => s.end("ok"));
srv.listen(19003, "127.0.0.1", () => {
  console.log("node listening 19003");
  try {
    const out = execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", ".temp\\client-test.ps1"], { encoding: "utf8", timeout: 20000 });
    console.log("client says:", out.trim());
  } catch (e) {
    console.log("client error:", e.message);
  }
  srv.close();
});

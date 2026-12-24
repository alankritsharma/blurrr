import { capture, loadAll } from "./store.js";

const $ = id => document.getElementById(id);
async function count() {
  const waiting = (await loadAll()).filter(item => !item.checked).length;
  $("open").textContent = waiting ? `Label ${waiting} waiting screen${waiting > 1 ? "s" : ""}` : "Open labelling";
}
$("capture").onclick = async () => {
  $("capture").disabled = true;
  const { message } = await capture();
  $("message").textContent = message;
  $("capture").disabled = false;
  await count();
};
$("open").onclick = () => chrome.runtime.openOptionsPage();
count();

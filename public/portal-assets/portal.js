addEventListener("pageshow", event => {
  if (event.persisted && document.body.classList.contains("signed-in")) location.reload();
});

document.querySelectorAll("[data-copy]").forEach(button => {
  button.addEventListener("click", async () => {
    const status = document.querySelector("[data-copy-status]");
    if (!status) return;
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      status.textContent = "Copied.";
    } catch {
      status.textContent = "Select and copy the text from the field above.";
    }
  });
});

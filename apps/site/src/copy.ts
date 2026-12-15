export function copyButtons(celebrate: (button: HTMLElement) => void = () => undefined) {
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-copy]")) {
    let reset = 0;
    button.addEventListener("click", async () => {
      const code = button.closest("[data-copy-from]")!.querySelector("code")!;
      try {
        await navigator.clipboard.writeText(code.textContent!);
        button.textContent = "Copied";
      } catch {
        getSelection()?.selectAllChildren(code);
        button.textContent = "Selected";
      }
      celebrate(button);
      clearTimeout(reset);
      reset = window.setTimeout(() => (button.textContent = "Copy"), 1800);
    });
  }
}

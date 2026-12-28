{
  const copy = document.getElementById('copy-agent');
  const dialog = document.getElementById(copy.dataset.dialog);
  const instructions = document.getElementById('agent-body');
  const status = copy.querySelector('[role=status]');
  // Take over the standard dialog trigger only when one-click copy is ready.
  delete copy.dataset.dialog;
  let timer;
  copy.onclick = async () => {
    clearTimeout(timer);
    status.textContent = '';
    try {
      await navigator.clipboard.writeText(instructions.textContent);
      status.textContent = 'Copied';
      timer = setTimeout(() => status.textContent = '', 2000);
    } catch {
      dialog.showModal();
      getSelection().selectAllChildren(instructions);
    }
  };
}

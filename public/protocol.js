for (const button of document.querySelectorAll('button')) {
  button.hidden = false
  button.onclick = async () => {
    const el = button.nextElementSibling,
      zh = el.parentElement.lang === 'zh'
    try {
      await navigator.clipboard.writeText(el.textContent)
      button.textContent = zh ? '已复制' : 'Copied'
    } catch {
      getSelection().selectAllChildren(el)
      button.textContent = zh
        ? '已选中，请手动复制'
        : 'Selected · Copy manually'
    }
  }
}

const reasons = [
  '文件中有摘要和参考文献，文件名命中「电影」。使用艺术学与美学模板时，可将它归入「视觉文化 / 电影与摄影」。',
  '与《电影研究.pdf》内容完全一致，只是改了文件名。保留一份即可，两份原文件都会留在原处。',
  '文件名包含「发票」，但文中也有摘要、关键词和参考文献。线索有冲突，建议打开确认后再勾选。',
  '文件名命中「报销单」。批量选择文献时会略过它。如果这份表格是研究材料，你可以手动保留。'
];
const rows = document.querySelectorAll('#files button');
rows.forEach((row, i) => row.addEventListener('click', () => {
  rows.forEach(item => item.setAttribute('aria-pressed', String(row === item)));
  document.querySelector('#explain').textContent = reasons[i];
}));
const modal = document.querySelector('dialog');
document.querySelector('#zoom').addEventListener('click', e => {
  if (!modal.showModal) return;
  e.preventDefault();
  modal.showModal();
});
modal.addEventListener('click', e => { if (e.target.tagName !== 'IMG') modal.close(); });

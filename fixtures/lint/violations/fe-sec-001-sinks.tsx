declare const el: HTMLElement;
declare const html: string;
export function bad() {
  el.innerHTML = html;
  el.insertAdjacentHTML('beforeend', html);
  document.write(html);
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}

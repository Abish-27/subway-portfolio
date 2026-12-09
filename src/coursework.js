export function renderCoursework(container, project) {
  const make=(tag,className,text)=>{
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text)node.textContent=text;
    return node;
  };
  const section=make('section','coursework');
  const title=make('h2','','Coursework by subject');title.id='coursework-title';
  section.setAttribute('aria-labelledby',title.id);section.append(title);
  const grid=make('div','coursework-grid');
  const columns=[make('div','coursework-column'),make('div','coursework-column')];
  project.coursework.forEach(group=>{
    const card=make('section','coursework-subject');card.append(make('h3','',group.group));
    group.sections.forEach(part=>{
      const label=[part.term,part.status].filter(Boolean).join(' · ');
      card.append(make('h4','coursework-status',label));
      const list=make('ul','coursework-list');
      part.items.forEach(([code,name])=>{
        const item=make('li');item.append(make('span','coursework-code',code),make('span','coursework-name',name));list.append(item);
      });
      card.append(list);
    });
    const column=group.group==='Computer Science'||group.group==='Statistics / Mathematics'?0:1;
    columns[column].append(card);
  });
  grid.append(...columns);
  section.append(grid);container.append(section);
}

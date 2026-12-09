export function renderCommunityGroups(container, groups) {
  const make=(tag,className,text)=>{
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text)node.textContent=text;
    return node;
  };
  const wrapper=make('div','community-groups');
  groups.forEach(group=>{
    const section=make('section','community-group');
    const header=make('div','community-heading');
    const intro=make('div');
    intro.append(make('p','community-meta',group.meta),make('h2','',group.title),make('p','community-role',group.role));
    header.append(intro);
    if(group.fact){const fact=make('div','community-fact');fact.append(make('strong','',group.fact.value),make('span','',group.fact.label));header.append(fact);}
    section.append(header,make('p','community-copy',group.body));
    const gallery=make('div','modal-gallery modal-gallery-collage');gallery.setAttribute('aria-label',`${group.title} photographs`);
    group.images.forEach(image=>{
      const figure=make('figure');
      const link=make('a','collage-photo');link.href=image.src;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label',`Open photo: ${image.caption}`);
      const photo=make('img');photo.src=image.src;photo.alt=image.alt;photo.loading='lazy';photo.decoding='async';link.append(photo);
      const caption=make('figcaption');caption.append(make('strong','',image.caption));
      figure.append(link,caption);gallery.append(figure);
    });
    section.append(gallery);wrapper.append(section);
  });
  container.append(wrapper);
}

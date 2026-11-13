export const isConfluenceLink = (link) => {
  const type = link.application && link.application.type;
  const url = link.object && link.object.url ? link.object.url : '';
  return type === 'com.atlassian.confluence' || /atlassian\.net\/wiki\//.test(url);
};

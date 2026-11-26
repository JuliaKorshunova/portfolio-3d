import React from 'react';
import { getFileType } from '../../../utils/formatters';

export default function FileIcon({ name }) {
  const type = getFileType(name);
  if (type === 'image')    return <span>🖼</span>;
  if (type === 'video')    return <span>🎬</span>;
  if (type === 'document') return <span>📄</span>;
  return <span>📎</span>;
}

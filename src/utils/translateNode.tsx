import React from 'react';

export function translateReactNode(
  node: React.ReactNode,
  t: (text: string) => string
): React.ReactNode {
  if (typeof node === 'string') {
    return t(node);
  }
  if (node === null || node === undefined || typeof node === 'number' || typeof node === 'boolean') {
    return node;
  }
  if (Array.isArray(node)) {
    return node.map((child, idx) => (
      <React.Fragment key={idx}>{translateReactNode(child, t)}</React.Fragment>
    ));
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    if (node.type === 'code' || node.type === 'pre' || node.type === 'kbd') {
      return node;
    }
    if (node.props.children !== undefined) {
      return React.cloneElement(node, undefined, translateReactNode(node.props.children, t));
    }
  }
  return node;
}

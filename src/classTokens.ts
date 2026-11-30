export function readClassTokens(classAttribute: string): string[] {
  return classAttribute.split(/\s+/).filter((token) => token.length > 0);
}

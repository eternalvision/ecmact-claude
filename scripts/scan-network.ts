import ts from 'typescript';

/** The modules that reach the network, with or without the prefix `node:`. */
const NETWORK = new Set(['http', 'https', 'http2', 'net', 'tls', 'dns', 'dgram', 'undici']);

/**
 * Tells whether a module specifier names a module that reaches the network.
 *
 * @param specifier - What follows `import`, `from` or `require(`.
 * @returns Whether it is one of the blocked modules.
 */
const isNetwork = (specifier: string): boolean =>
  NETWORK.has(specifier.replace(/^node:/, '').split('/')[0] as string);

/**
 * Tells whether an identifier only names a property or a member, so it does not refer to a variable.
 *
 * @param node - The identifier.
 * @returns Whether it is a name of a property.
 */
const isPropertyName = (node: ts.Identifier): boolean => {
  const parent = node.parent;
  return (
    (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
    (ts.isPropertyAssignment(parent) && parent.name === node) ||
    (ts.isMethodDeclaration(parent) && parent.name === node) ||
    (ts.isPropertyDeclaration(parent) && parent.name === node) ||
    (ts.isGetAccessorDeclaration(parent) && parent.name === node) ||
    (ts.isSetAccessorDeclaration(parent) && parent.name === node) ||
    (ts.isBindingElement(parent) && parent.propertyName === node) ||
    (ts.isImportSpecifier(parent) && parent.propertyName === node) ||
    (ts.isExportSpecifier(parent) && parent.propertyName === node)
  );
};

/**
 * Finds what a bundle uses to reach the network, by its syntax tree: an `import`, `import()` or `require` of
 * `http`, `https`, `http2`, `net`, `tls`, `dns`, `dgram` or `undici`, and the global `fetch`. A property
 * named `fetch` and a variable of that name that the bundle declares do not count.
 *
 * @param source - The text of the bundle.
 * @returns One line per use, with its line number; empty when there is none.
 */
export const networkUses = (source: string): string[] => {
  const name = 'bundle.mjs';
  const file = ts.createSourceFile(name, source, ts.ScriptTarget.ESNext, true, ts.ScriptKind.JS);
  const host = ts.createCompilerHost({});
  const getSourceFile = host.getSourceFile.bind(host);
  /**
   * Serves the bundle from memory.
   *
   * @param path - The file asked for.
   * @param rest - The other arguments of the host.
   * @returns The bundle for its name, the host's answer for the rest.
   */
  host.getSourceFile = (path, ...rest) => (path === name ? file : getSourceFile(path, ...rest));
  const program = ts.createProgram(
    [name],
    { allowJs: true, noLib: true, noResolve: true, noEmit: true, target: ts.ScriptTarget.ESNext },
    host,
  );
  const checker = program.getTypeChecker();
  const found: string[] = [];
  /**
   * Records a use.
   *
   * @param node - Where it is.
   * @param what - What it is.
   */
  const report = (node: ts.Node, what: string): void => {
    found.push(`line ${file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1}: ${what}`);
  };
  /**
   * Looks at a node and its children.
   *
   * @param node - The node.
   */
  const visit = (node: ts.Node): void => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier) &&
      isNetwork(node.moduleSpecifier.text)
    ) {
      report(node, `imports ${node.moduleSpecifier.text}`);
    }
    if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
    ) {
      const [argument] = node.arguments;
      if (!argument || !ts.isStringLiteralLike(argument))
        report(node, 'loads a module by a computed name');
      else if (isNetwork(argument.text)) report(node, `loads ${argument.text}`);
    }
    if (ts.isIdentifier(node) && node.text === 'fetch' && !isPropertyName(node)) {
      const symbol = ts.isShorthandPropertyAssignment(node.parent)
        ? checker.getShorthandAssignmentValueSymbol(node.parent)
        : checker.getSymbolAtLocation(node);
      if (!symbol?.declarations?.length) report(node, 'uses the global fetch');
    }
    if (
      ts.isPropertyAccessExpression(node) &&
      node.name.text === 'fetch' &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'globalThis'
    ) {
      report(node, 'uses globalThis.fetch');
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
};

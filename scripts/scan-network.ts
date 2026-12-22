import ts from 'typescript';

/** The only modules the bundle may import, with or without the prefix `node:`: files, paths, URLs, the process and hashes. */
const ALLOWED = new Set(['fs', 'path', 'url', 'process', 'crypto']);

/** Names that load a module in a way the scan cannot follow, or that bring the network in at run time. */
const LOADERS = new Set(['require', '__require', 'createRequire', 'getBuiltinModule']);

/** Globals that reach the network. */
const GLOBALS = new Set(['fetch', 'WebSocket', 'EventSource']);

/** Objects that hold the globals. */
const HOLDERS = new Set(['globalThis', 'global', 'self', 'window']);

/**
 * Tells whether a module specifier is outside the few modules the bundle may import.
 *
 * @param specifier - What follows `import` or `from`.
 * @returns Whether it is not allowed.
 */
const isForbidden = (specifier: string): boolean => !ALLOWED.has(specifier.replace(/^node:/, ''));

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
 * Finds what a bundle uses to reach the network, by its syntax tree. The bundle may import only `fs`, `path`,
 * `url`, `process` and `crypto`; it may not use `require`, `createRequire` or `getBuiltinModule`, which load
 * what the scan cannot follow; and it may not use the globals `fetch`, `WebSocket` and `EventSource`, also
 * through `globalThis`, `global`, `self` or `window`. A property or a variable of that name that the bundle
 * declares itself does not count.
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
      isForbidden(node.moduleSpecifier.text)
    ) {
      report(node, `imports ${node.moduleSpecifier.text}`);
    }
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const [argument] = node.arguments;
      if (!argument || !ts.isStringLiteralLike(argument))
        report(node, 'imports a module by a computed name');
      else if (isForbidden(argument.text)) report(node, `imports ${argument.text}`);
    }
    if (ts.isIdentifier(node) && LOADERS.has(node.text)) report(node, `uses ${node.text}`);
    if (ts.isIdentifier(node) && GLOBALS.has(node.text) && !isPropertyName(node)) {
      const symbol = ts.isShorthandPropertyAssignment(node.parent)
        ? checker.getShorthandAssignmentValueSymbol(node.parent)
        : checker.getSymbolAtLocation(node);
      if (!symbol?.declarations?.length) report(node, `uses the global ${node.text}`);
    }
    if (
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      HOLDERS.has(node.expression.text) &&
      GLOBALS.has(node.name.text)
    ) {
      report(node, `uses ${node.expression.text}.${node.name.text}`);
    }
    if (
      ts.isElementAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      HOLDERS.has(node.expression.text) &&
      ts.isStringLiteralLike(node.argumentExpression) &&
      GLOBALS.has(node.argumentExpression.text)
    ) {
      report(node, `uses ${node.expression.text}['${node.argumentExpression.text}']`);
    }
    if (
      ts.isVariableDeclaration(node) &&
      ts.isObjectBindingPattern(node.name) &&
      node.initializer &&
      ts.isIdentifier(node.initializer) &&
      HOLDERS.has(node.initializer.text)
    ) {
      for (const element of node.name.elements) {
        const taken = element.propertyName ?? element.name;
        if (ts.isIdentifier(taken) && GLOBALS.has(taken.text)) {
          report(element, `takes ${taken.text} from ${node.initializer.text}`);
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
};

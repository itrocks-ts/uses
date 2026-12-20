import type * as TypeScriptAST from 'typescript/ast'

export type { ClassDeclaration } from 'typescript/ast'
export type { ModifierLike }     from 'typescript/ast'
export type { SourceFile }       from 'typescript/ast'
export type { Statement }        from 'typescript/ast'

const legacy = (require('typescript/package.json') as { version: string }).version.startsWith('7.0.')
const prefix = legacy ? 'typescript/unstable/ast' : 'typescript/ast'

export const {
	isClassDeclaration,
	isImportDeclaration,
	isNamedImports,
	SyntaxKind,
	TokenFlags
} = require(prefix) as typeof TypeScriptAST

export const factory = require(prefix + '/factory') as typeof import('typescript/ast/factory')

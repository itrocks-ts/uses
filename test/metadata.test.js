const assert = require('node:assert/strict')
const { test } = require('node:test')
const { decoratorOf: classDecoratorOf } = require('@itrocks/decorator/class')
const { decoratorOf } = require('@itrocks/decorator/property')
const { Uses } = require('../cjs/uses')

test('propagates arbitrary class and field metadata without constructing a mixin', async () => {
	const name = Symbol('metadata')
	const field = Symbol('field')
	class Mixin {
		constructor() { throw new Error('Must not construct a mixin to read metadata') }
	}
	class Target {}
	Reflect.defineMetadata(name, 'class', Mixin)
	Reflect.defineMetadata(name, 'field', Mixin.prototype, 'default')
	Reflect.defineMetadata(name, 'symbol', Mixin.prototype, field)
	const Mixed = Uses(Mixin)(Target)
	class Child extends Mixed {}

	assert.equal(classDecoratorOf(Child, name), 'class')
	assert.equal(decoratorOf(Child, 'default', name), 'field')
	assert.equal(decoratorOf(Child, field, name), 'symbol')
	const esm = await import('@itrocks/decorator/property')
	assert.equal(esm.decoratorOf(Child, 'default', name), 'field')
	Reflect.defineMetadata(name, 'updated', Mixin.prototype, 'default')
	assert.equal(decoratorOf(Child, 'default', name), 'updated')
	assert.equal(decoratorOf(Target, 'default', name), undefined)
})

test('resolves nested mixins in declaration order and preserves explicit overrides', () => {
	const name = Symbol('metadata')
	class Base {}
	class First extends Base {}
	class Last {}
	class Target {}
	Reflect.defineMetadata(name, 'base', Base.prototype, 'inherited')
	Reflect.defineMetadata(name, 'first', First.prototype, 'value')
	Reflect.defineMetadata(name, 'last', Last.prototype, 'value')
	const Nested = Uses(First, Last)(Target)
	class Child extends Uses(Nested)(Target) {}

	assert.equal(decoratorOf(Child, 'inherited', name), 'base')
	assert.equal(decoratorOf(new Child(), 'value', name), 'last')
	Reflect.defineMetadata(name, 'child', Child.prototype, 'value')
	assert.equal(decoratorOf(new Child(), 'value', name), 'child')
	assert.equal(decoratorOf(Nested, 'value', name), 'last')
	Reflect.defineMetadata(name, undefined, Child.prototype, 'value')
	assert.equal(decoratorOf(Child, 'value', name), undefined)
})

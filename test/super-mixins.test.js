const assert     = require('node:assert/strict')
const { test }   = require('node:test')
const { Super }  = require('../cjs/uses.js')
const { Uses }   = require('../cjs/uses.js')
const { usesOf } = require('../cjs/uses.js')

class Base
{

	method() { return this.value }

}

class First
{

	method() { return Super(this, First).method.call(this) + '-first' }

}

class Second
{

	method() { return Super(this, Second).method.call(this) + '-second' }

}

test('chains every override from the same Uses declaration', () => {
	const Mixed = Uses(First, Second)(Base)
	const object = new Mixed()
	object.value = 'base'
	assert.equal(object.method(), 'base-first-second')
	assert.deepEqual(usesOf(Mixed), [First, Second])
	assert.equal(Object.getPrototypeOf(Mixed.prototype), Base.prototype)
})

test('initialises each constructor once and preserves method descriptors', () => {
	const calls = []
	class Target
	{
		constructor(value)
		{
			calls.push('target')
			this.value = value
		}
	}
	class Initial
	{
		constructor(value)
		{
			calls.push('initial')
			this.initial = value + 1
		}
		get label() { return this.value + '-label' }
	}
	class Last
	{
		constructor(value)
		{
			calls.push('last')
			this.last = value + 2
		}
	}
	const Mixed = Uses(Initial, Last)(Target)
	const object = new Mixed(1)
	assert.deepEqual(calls, ['target', 'initial', 'last'])
	assert.equal(object.value, 1)
	assert.equal(object.initial, 2)
	assert.equal(object.last, 3)
	assert.equal(object.label, '1-label')
	assert.deepEqual(
		Object.getOwnPropertyDescriptor(Mixed.prototype, 'label'),
		Object.getOwnPropertyDescriptor(Initial.prototype, 'label')
	)
})

test('keeps independent previous implementations for sibling compositions', () => {
	class SiblingBase
	{
		method() { return 'sibling' }
	}
	const Main = Uses(First, Second)(Base)
	const Sibling = Uses(First, Second)(SiblingBase)
	const object = new Main()
	object.value = 'main'
	assert.equal(object.method(), 'main-first-second')
	assert.equal(new Sibling().method(), 'sibling-first-second')
	assert.equal(object.method(), 'main-first-second')
})

test('locates mixin snapshots through an ordinary subclass', () => {
	const Mixed = Uses(First, Second)(Base)
	class Child extends Mixed
	{
		method() { return super.method() + '-child' }
	}
	const object = new Child()
	object.value = 'base'
	assert.equal(object.method(), 'base-first-second-child')
})

test('preserves fallback when the later mixin has no result', () => {
	class EmptyBase
	{
		view() { return undefined }
	}
	class OrderedView
	{
		view() { return Super(this, OrderedView).view.call(this) ?? 'ordered' }
	}
	class TreeView
	{
		view() { return Super(this, TreeView).view.call(this) }
	}
	const Mixed = Uses(OrderedView, TreeView)(EmptyBase)
	assert.equal(new Mixed().view(), 'ordered')
})

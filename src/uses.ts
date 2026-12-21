import { baseType }        from '@itrocks/class-type'
import { ObjectOrType }    from '@itrocks/class-type'
import { Type }            from '@itrocks/class-type'
import { decorate }        from '@itrocks/decorator/class'
import { ownDecoratorOf }  from '@itrocks/decorator/class'
import { inheritMetadata } from '@itrocks/decorator/metadata'

const previousMixins = new WeakMap<Type, Map<Type, object>>()

export function Super<T extends object>(self: object, mixin?: Type): T
{
	let prototype = Object.getPrototypeOf(self)
	if (mixin) {
		while (prototype) {
			const type = Object.getOwnPropertyDescriptor(prototype, 'constructor')?.value
			if (type && usesOf(type).includes(mixin)) {
				const previous = previousMixins.get(type)?.get(mixin)
				if (previous) return previous as T
				break
			}
			prototype = Object.getPrototypeOf(prototype)
		}
		if (!prototype) {
			throw new TypeError('Mixin ' + mixin.name + ' is not applied to this object')
		}
	}
	return Object.getPrototypeOf(prototype)
}

function uses<T extends Type>(target: T, mixins: Type[]): T
{
	const builtTarget = (() => class extends target {
		[index: string]: any
		constructor(...args: any[]) {
			super(...args)
			for (const mixin of mixins) this[mixin.name](...args)
		}
	})()

	const previous = new Map<Type, object>()
	previousMixins.set(builtTarget, previous)

	for (const mixin of mixins) {
		const snapshot = Object.create(target.prototype)
		for (const [name, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(builtTarget.prototype))) {
			if (name === 'constructor') continue
			Object.defineProperty(snapshot, name, descriptor)
		}
		previous.set(mixin, snapshot)

		const already = ['constructor']
		let   proto   = mixin.prototype
		while (proto.constructor !== Object) {
			for (const [name, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(proto))) {
				if (already.includes(name)) continue
				already.push(name)
				Object.defineProperty(builtTarget.prototype, name, descriptor)
			}
			proto = Object.getPrototypeOf(proto)
		}
	}

	for (const mixin of mixins) {
		Object.defineProperty(builtTarget.prototype, mixin.name, {
			configurable: true,
			enumerable:   false,
			value:        function(...args: any[]) { Object.assign(this, new mixin(...args)) },
			writable:     true
		})
	}

	const sources = [...mixins].reverse()
	inheritMetadata(builtTarget, sources)
	inheritMetadata(builtTarget.prototype, sources.map(source => source.prototype))

	return builtTarget
}

const USES = Symbol('uses')

export function Uses<T extends object>(...mixins: Type[])
{
	return (target: Type<T>) => {
		mixins = mixins.concat(usesOf(target))
		const builtTarget = uses(target, mixins)
		decorate<T>(USES, mixins)(builtTarget as any)
		return builtTarget as any
	}
}

export function usesOf(target: ObjectOrType, resolveBuiltClass = false)
{
	const usesOf = ownDecoratorOf<Type[]>(target, USES, [])
	return resolveBuiltClass
		? usesOf.map(type => baseType(type))
		: usesOf
}

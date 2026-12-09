import { PACKAGE_NAME } from '../index.js'

describe('index', () => {
	it('exports the package name', () => {
		expect(PACKAGE_NAME).toBe('@sofie-automation/sofie-lsg-client')
	})
})

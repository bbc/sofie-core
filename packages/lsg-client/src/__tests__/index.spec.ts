import { PACKAGE_NAME } from '#lsg-client/index.js'

describe('index', () => {
	it('exports the package name', () => {
		expect(PACKAGE_NAME).toBe('@sofie-automation/lsg-client')
	})
})

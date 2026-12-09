export interface IStateTopic {
	//unique name of the topic
	id: string
	//subscribe a handler to the topic (sends updates only the single entity that changed, eg. a segment), the function also returns the initial state (list of all entities in the topic to initialize the handler)
	subscribe: () => void
	//unsubscribe a handler from the topic
	unsubscribe: () => void
	//send requests to the topic (currently only supported by ping) response is handled through the registered handler in the subscribe topic.
	//should also come in handy to query a single entity, update would be sent tho all handlers if changed, keeping the cache fresh and returned here.
	//TODO: figure out a way to lock the async send function and return the response here as well.
	get: () => void
	//get the full state the topic normally sends incremental updates for (eg. all segments) this will have to be implemented at a later point when we expose these states over REST too.
	getState: () => void
}

//this could take the LSG handler in it's constructor and use it internally.

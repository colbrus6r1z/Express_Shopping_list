import items from './fakeDb.js'

class Item {
    constructor(name, price) {
        this.name = name;
        this.price = price;

        items.push(this);
    }
//Show all items in cart
    static findAll() {
        return items;
    }
//Search for an item by name
    static find(name) {
        const foundItem = items.find(i => i.name === name);
        if(foundItem === undefined){
            throw { message: "Item not Found", status: 404 };
        }
        return foundItem;
    }
//Update an item by name
    static update(name, data) {
        let foundItem = Item.find(name);
        foundItem.name = data.name;
        if (data.price !== undefined) foundItem.price = data.price;

        return foundItem;
    }

//Delete an item by name
    static delete(name) {
        let foundIdx = items.findIndex(i => i.name === name);
        if (foundIdx === -1) {
            throw {message: "Item not Found", status: 404};
        }
        items.splice(foundIdx, 1);
    }
}

export default Item
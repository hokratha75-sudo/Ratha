export class Product {
  private _id: number | null;
  private _name: string;
  private _price: number;
  private _quantity: number;
  private _category: string;
  private _imageUrl: string | null;

  constructor(id: number | null, name: string, price: number, quantity: number, category: string, imageUrl: string | null = null) {
    this._id = id;
    this._name = name;
    this._price = price;
    this._quantity = quantity;
    this._category = category;
    this._imageUrl = imageUrl;
  }

  // Getters and Setters
  public get id(): number | null { return this._id; }
  public set id(value: number | null) { this._id = value; }

  public get name(): string { return this._name; }
  public set name(value: string) { this._name = value; }

  public get price(): number { return this._price; }
  public set price(value: number) { this._price = value; }

  public get quantity(): number { return this._quantity; }
  public set quantity(value: number) { this._quantity = value; }

  public get category(): string { return this._category; }
  public set category(value: string) { this._category = value; }

  public get imageUrl(): string | null { return this._imageUrl; }
  public set imageUrl(value: string | null) { this._imageUrl = value; }

  // Ensure correct JSON serialization for the frontend
  public toJSON() {
    return {
      id: this._id,
      name: this._name,
      price: this._price,
      quantity: this._quantity,
      category: this._category,
      imageUrl: this._imageUrl
    };
  }

  // Business Logic
  public hasStock(requested: number): boolean {
    return this._quantity >= requested;
  }
}

export class User {
  private _id: number;
  private _username: string;
  private _role: 'admin' | 'cashier';

  constructor(id: number, username: string, role: 'admin' | 'cashier') {
    this._id = id;
    this._username = username;
    this._role = role;
  }

  public get id(): number { return this._id; }
  public get username(): string { return this._username; }
  public get role(): 'admin' | 'cashier' { return this._role; }

  public toJSON() {
    return {
      id: this._id,
      username: this._username,
      role: this._role
    };
  }
}

export interface ReceiptItem {
  productId: number;
  name?: string;
  quantity: number;
  priceAtSale: number;
}

export class Customer {
  constructor(
    public id: number | null,
    public name: string,
    public email: string | null,
    public phone: string | null,
    public points: number = 0,
    public createdAt?: string
  ) {}

  public toJSON() {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      phone: this.phone,
      points: this.points,
      createdAt: this.createdAt
    };
  }
}

export class Employee {
  constructor(
    public id: number | null,
    public userId: number,
    public name: string,
    public hourlyRate: number = 0,
    public totalHours: number = 0
  ) {}

  public toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      name: this.name,
      hourlyRate: this.hourlyRate,
      totalHours: this.totalHours
    };
  }
}

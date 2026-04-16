import { OrderData, DeliveryStatus, CustomerSegment, ShippingMode } from './types';

const CATEGORIES = [
  'Electronics', 'Apparel', 'Fitness', 'Footwear', 'Golf', 'Outdoors', 
  'Health & Beauty', 'Pet Supplies', 'Home & Garden', 'Technology'
];

const MARKETS = ['Pacific Asia', 'USCA', 'Europe', 'LATAM', 'Africa'];

const PRODUCT_NAMES = [
  'Smart Watch Pro', 'Running Shoes X1', 'Leather Wallet Luxe', 'Yoga Mat Premium',
  'Golf Clubs Set', 'Hiking Backpack', 'Skin Care Kit', 'Dog Food Organic',
  'Garden Sprinkler', 'Laptop 15-inch'
];

const CITIES = ['San Francisco', 'New York', 'London', 'Tokyo', 'Berlin', 'Sao Paulo', 'Singapore'];

export const generateMockData = (count: number = 200): OrderData[] => {
  const data: OrderData[] = [];
  const now = new Date();

  for (let i = 0; i < count; i++) {
    const productPrice = parseFloat((Math.random() * 200 + 10).toFixed(2));
    const quantity = Math.floor(Math.random() * 5) + 1;
    const discountRate = Math.random() < 0.3 ? parseFloat((Math.random() * 0.25).toFixed(2)) : 0;
    const itemTotal = parseFloat((productPrice * quantity * (1 - discountRate)).toFixed(2));
    const sales = productPrice * quantity;
    const profitRatio = parseFloat((Math.random() * 0.4 - 0.05).toFixed(4)); // -5% to 35%
    const profit = parseFloat((itemTotal * profitRatio).toFixed(2));
    
    const orderDate = new Date(now.getTime() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString();

    data.push({
      type: Math.random() > 0.5 ? 'Debit' : 'Credit',
      daysForShippingReal: Math.floor(Math.random() * 10) + 1,
      daysForShipmentScheduled: Math.floor(Math.random() * 7) + 2,
      benefitPerOrder: profit,
      salesPerCustomer: sales,
      deliveryStatus: ['Complete', 'Pending', 'On Hold', 'Cancelled'][Math.floor(Math.random() * 4)] as DeliveryStatus,
      lateDeliveryRisk: Math.random() > 0.8 ? 1 : 0,
      categoryId: `CAT_${Math.floor(Math.random() * 10)}`,
      categoryName: CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)],
      customerCity: CITIES[Math.floor(Math.random() * CITIES.length)],
      customerCountry: 'USA',
      customerFirstName: 'Customer',
      customerLastName: String(i),
      customerId: `CUST_${1000 + (i % 50)}`, // Reuse customers for aggregation
      customerSegment: ['Consumer', 'Corporate', 'Home Office'][Math.floor(Math.random() * 3)] as CustomerSegment,
      customerState: 'State',
      customerStreet: 'Street ' + i,
      customerZipcode: '12345',
      departmentId: 'DEPT_1',
      departmentName: 'Logistics',
      latitude: 0,
      longitude: 0,
      market: MARKETS[Math.floor(Math.random() * MARKETS.length)],
      orderCity: CITIES[Math.floor(Math.random() * CITIES.length)],
      orderCountry: 'USA',
      orderCustomerId: `CUST_${1000 + (i % 50)}`,
      orderItemDiscount: parseFloat((sales * discountRate).toFixed(2)),
      orderItemDiscountRate: discountRate,
      orderItemProductPrice: productPrice,
      orderItemProfitRatio: profitRatio,
      orderItemQuantity: quantity,
      sales: sales,
      orderItemTotal: itemTotal,
      orderProfitPerOrder: profit,
      orderRegion: 'North America',
      orderState: 'State',
      orderStatus: 'Complete',
      productName: PRODUCT_NAMES[Math.floor(Math.random() * PRODUCT_NAMES.length)],
      productPrice: productPrice,
      shippingMode: ['Standard Class', 'First Class', 'Second Class', 'Same Day'][Math.floor(Math.random() * 4)] as ShippingMode,
      orderDate: orderDate,
    });
  }

  return data;
};

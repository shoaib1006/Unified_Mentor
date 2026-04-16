/**
 * Data types for Supply Chain Performance Analysis
 */

export type DeliveryStatus = 'Complete' | 'Pending' | 'On Hold' | 'Cancelled';
export type CustomerSegment = 'Consumer' | 'Corporate' | 'Home Office';
export type ShippingMode = 'Standard Class' | 'First Class' | 'Second Class' | 'Same Day';

export interface OrderData {
  type: string;
  daysForShippingReal: number;
  daysForShipmentScheduled: number;
  benefitPerOrder: number;
  salesPerCustomer: number;
  deliveryStatus: DeliveryStatus;
  lateDeliveryRisk: number; // 0 or 1
  categoryId: string;
  categoryName: string;
  customerCity: string;
  customerCountry: string;
  customerFirstName: string;
  customerLastName: string;
  customerId: string;
  customerSegment: CustomerSegment;
  customerState: string;
  customerStreet: string;
  customerZipcode: string;
  departmentId: string;
  departmentName: string;
  latitude: number;
  longitude: number;
  market: string;
  orderCity: string;
  orderCountry: string;
  orderCustomerId: string;
  orderItemDiscount: number;
  orderItemDiscountRate: number;
  orderItemProductPrice: number;
  orderItemProfitRatio: number;
  orderItemQuantity: number;
  sales: number;
  orderItemTotal: number;
  orderProfitPerOrder: number;
  orderRegion: string;
  orderState: string;
  orderStatus: string;
  productName: string;
  productPrice: number;
  shippingMode: ShippingMode;
  orderDate: string; // Added for trend analysis
}

export interface KPIStats {
  totalRevenue: number;
  totalProfit: number;
  avgProfitMargin: number;
  totalOrders: number;
  discountImpact: number;
}

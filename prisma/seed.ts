import { PrismaClient, UserRole, DriverStatus, OrderStatus, OrderType } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seed...');

  // Clean up existing data (in development only)
  await prisma.review.deleteMany();
  await prisma.delivery.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.menuCategory.deleteMany();
  await prisma.restaurant.deleteMany();
  await prisma.payout.deleteMany();
  await prisma.driverProfile.deleteMany();
  await prisma.address.deleteMany();
  await prisma.passwordReset.deleteMany();
  await prisma.user.deleteMany();

  console.log('Cleaned up existing data');

  // Hash password for all users
  const hashedPassword = await bcrypt.hash('password123', 10);

  // Create Admin User
  const admin = await prisma.user.create({
    data: {
      email: 'admin@fooddelivery.com',
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      phone: '+1234567890',
      role: UserRole.ADMIN,
      isActive: true,
      emailVerified: true,
    },
  });
  console.log('Created admin user:', admin.email);

  // Create Customers
  const customer1 = await prisma.user.create({
    data: {
      email: 'customer1@example.com',
      password: hashedPassword,
      firstName: 'John',
      lastName: 'Doe',
      phone: '+1234567891',
      role: UserRole.CUSTOMER,
      isActive: true,
      emailVerified: true,
      addresses: {
        create: [
          {
            label: 'Home',
            street: '123 Main Street',
            city: 'New York',
            state: 'NY',
            zipCode: '10001',
            country: 'US',
            latitude: 40.7128,
            longitude: -74.006,
            isDefault: true,
          },
          {
            label: 'Work',
            street: '456 Office Ave',
            city: 'New York',
            state: 'NY',
            zipCode: '10002',
            country: 'US',
            latitude: 40.7282,
            longitude: -73.7949,
            isDefault: false,
          },
        ],
      },
    },
    include: { addresses: true },
  });
  console.log('Created customer:', customer1.email);

  const customer2 = await prisma.user.create({
    data: {
      email: 'customer2@example.com',
      password: hashedPassword,
      firstName: 'Jane',
      lastName: 'Smith',
      phone: '+1234567892',
      role: UserRole.CUSTOMER,
      isActive: true,
      emailVerified: true,
      addresses: {
        create: {
          label: 'Home',
          street: '789 Oak Lane',
          city: 'Brooklyn',
          state: 'NY',
          zipCode: '11201',
          country: 'US',
          latitude: 40.6892,
          longitude: -73.9857,
          isDefault: true,
        },
      },
    },
    include: { addresses: true },
  });
  console.log('Created customer:', customer2.email);

  // Create Restaurant Owners with Restaurants
  const restaurantOwner1 = await prisma.user.create({
    data: {
      email: 'owner1@restaurant.com',
      password: hashedPassword,
      firstName: 'Mario',
      lastName: 'Rossi',
      phone: '+1234567893',
      role: UserRole.RESTAURANT_OWNER,
      isActive: true,
      emailVerified: true,
    },
  });

  const restaurant1 = await prisma.restaurant.create({
    data: {
      ownerId: restaurantOwner1.id,
      name: "Mario's Italian Kitchen",
      description: 'Authentic Italian cuisine with fresh ingredients and traditional recipes',
      phone: '+1234567900',
      email: 'contact@mariositalian.com',
      street: '100 Little Italy St',
      city: 'New York',
      state: 'NY',
      zipCode: '10012',
      latitude: 40.7195,
      longitude: -73.9977,
      rating: 4.5,
      isActive: true,
      openingTime: '10:00',
      closingTime: '22:00',
      imageUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4',
      categories: {
        create: [
          {
            name: 'Appetizers',
            description: 'Start your meal right',
            sortOrder: 1,
            items: {
              create: [
                {
                  name: 'Bruschetta',
                  description: 'Grilled bread rubbed with garlic and topped with tomatoes, basil, and olive oil',
                  price: 8.99,
                  isAvailable: true,
                  prepTime: 10,
                },
                {
                  name: 'Calamari Fritti',
                  description: 'Crispy fried calamari served with marinara sauce',
                  price: 12.99,
                  isAvailable: true,
                  prepTime: 15,
                },
              ],
            },
          },
          {
            name: 'Pasta',
            description: 'Handmade pasta dishes',
            sortOrder: 2,
            items: {
              create: [
                {
                  name: 'Spaghetti Carbonara',
                  description: 'Classic Roman pasta with eggs, cheese, pancetta, and black pepper',
                  price: 16.99,
                  isAvailable: true,
                  prepTime: 20,
                },
                {
                  name: 'Fettuccine Alfredo',
                  description: 'Creamy parmesan sauce with fettuccine pasta',
                  price: 15.99,
                  isAvailable: true,
                  prepTime: 20,
                },
                {
                  name: 'Penne Arrabbiata',
                  description: 'Spicy tomato sauce with garlic and red chili peppers',
                  price: 14.99,
                  isAvailable: true,
                  prepTime: 18,
                },
              ],
            },
          },
          {
            name: 'Pizza',
            description: 'Wood-fired pizzas',
            sortOrder: 3,
            items: {
              create: [
                {
                  name: 'Margherita',
                  description: 'Fresh mozzarella, tomato sauce, and basil',
                  price: 14.99,
                  isAvailable: true,
                  prepTime: 15,
                },
                {
                  name: 'Pepperoni',
                  description: 'Classic pepperoni with mozzarella cheese',
                  price: 16.99,
                  isAvailable: true,
                  prepTime: 15,
                },
              ],
            },
          },
          {
            name: 'Desserts',
            description: 'Sweet endings',
            sortOrder: 4,
            items: {
              create: [
                {
                  name: 'Tiramisu',
                  description: 'Classic Italian coffee-flavored dessert',
                  price: 8.99,
                  isAvailable: true,
                  prepTime: 5,
                },
                {
                  name: 'Panna Cotta',
                  description: 'Italian cream dessert with berry sauce',
                  price: 7.99,
                  isAvailable: true,
                  prepTime: 5,
                },
              ],
            },
          },
        ],
      },
    },
    include: {
      categories: {
        include: {
          items: true,
        },
      },
    },
  });
  console.log('Created restaurant:', restaurant1.name);

  // Create second restaurant
  const restaurantOwner2 = await prisma.user.create({
    data: {
      email: 'owner2@restaurant.com',
      password: hashedPassword,
      firstName: 'Chen',
      lastName: 'Wei',
      phone: '+1234567894',
      role: UserRole.RESTAURANT_OWNER,
      isActive: true,
      emailVerified: true,
    },
  });

  const restaurant2 = await prisma.restaurant.create({
    data: {
      ownerId: restaurantOwner2.id,
      name: 'Golden Dragon',
      description: 'Authentic Chinese cuisine featuring Szechuan and Cantonese dishes',
      phone: '+1234567901',
      email: 'contact@goldendragon.com',
      street: '50 Chinatown Square',
      city: 'New York',
      state: 'NY',
      zipCode: '10013',
      latitude: 40.7158,
      longitude: -73.9970,
      rating: 4.3,
      isActive: true,
      openingTime: '11:00',
      closingTime: '23:00',
      imageUrl: 'https://images.unsplash.com/photo-1552566626-52f8b828add9',
      categories: {
        create: [
          {
            name: 'Starters',
            description: 'Appetizers and dim sum',
            sortOrder: 1,
            items: {
              create: [
                {
                  name: 'Spring Rolls',
                  description: 'Crispy vegetable spring rolls with sweet chili sauce',
                  price: 7.99,
                  isAvailable: true,
                  prepTime: 10,
                },
                {
                  name: 'Dumplings',
                  description: 'Steamed pork dumplings (6 pieces)',
                  price: 9.99,
                  isAvailable: true,
                  prepTime: 12,
                },
              ],
            },
          },
          {
            name: 'Main Courses',
            description: 'Signature dishes',
            sortOrder: 2,
            items: {
              create: [
                {
                  name: 'Kung Pao Chicken',
                  description: 'Spicy stir-fried chicken with peanuts and vegetables',
                  price: 15.99,
                  isAvailable: true,
                  prepTime: 20,
                },
                {
                  name: 'Sweet and Sour Pork',
                  description: 'Crispy pork in tangy sweet and sour sauce',
                  price: 14.99,
                  isAvailable: true,
                  prepTime: 18,
                },
                {
                  name: 'Beef with Broccoli',
                  description: 'Tender beef slices with fresh broccoli in oyster sauce',
                  price: 16.99,
                  isAvailable: true,
                  prepTime: 20,
                },
              ],
            },
          },
          {
            name: 'Rice & Noodles',
            description: 'Classic staples',
            sortOrder: 3,
            items: {
              create: [
                {
                  name: 'Fried Rice',
                  description: 'Egg fried rice with vegetables and choice of protein',
                  price: 12.99,
                  isAvailable: true,
                  prepTime: 15,
                },
                {
                  name: 'Lo Mein',
                  description: 'Stir-fried noodles with vegetables',
                  price: 13.99,
                  isAvailable: true,
                  prepTime: 15,
                },
              ],
            },
          },
        ],
      },
    },
    include: {
      categories: {
        include: {
          items: true,
        },
      },
    },
  });
  console.log('Created restaurant:', restaurant2.name);

  // Create a pending restaurant (not yet approved)
  const restaurantOwner3 = await prisma.user.create({
    data: {
      email: 'owner3@restaurant.com',
      password: hashedPassword,
      firstName: 'Alex',
      lastName: 'Johnson',
      phone: '+1234567895',
      role: UserRole.RESTAURANT_OWNER,
      isActive: true,
      emailVerified: true,
    },
  });

  const restaurant3 = await prisma.restaurant.create({
    data: {
      ownerId: restaurantOwner3.id,
      name: 'Burger Palace',
      description: 'Gourmet burgers and craft shakes',
      phone: '+1234567902',
      street: '200 Burger Ave',
      city: 'New York',
      state: 'NY',
      zipCode: '10014',
      isActive: false, // Pending approval
      openingTime: '11:00',
      closingTime: '21:00',
      categories: {
        create: {
          name: 'Burgers',
          sortOrder: 1,
          items: {
            create: [
              {
                name: 'Classic Cheeseburger',
                description: 'Beef patty with cheese, lettuce, tomato, and special sauce',
                price: 12.99,
                isAvailable: true,
                prepTime: 15,
              },
            ],
          },
        },
      },
    },
  });
  console.log('Created pending restaurant:', restaurant3.name);

  // Create Drivers
  const driverUser1 = await prisma.user.create({
    data: {
      email: 'driver1@delivery.com',
      password: hashedPassword,
      firstName: 'Mike',
      lastName: 'Wilson',
      phone: '+1234567896',
      role: UserRole.DRIVER,
      isActive: true,
      emailVerified: true,
    },
  });

  const driver1 = await prisma.driverProfile.create({
    data: {
      userId: driverUser1.id,
      licenseNumber: 'DL123456',
      vehicleType: 'Car',
      vehiclePlate: 'ABC-1234',
      status: DriverStatus.AVAILABLE,
      currentLatitude: 40.7128,
      currentLongitude: -74.006,
      rating: 4.8,
      totalDeliveries: 150,
      isVerified: true,
    },
  });
  console.log('Created verified driver:', driverUser1.email);

  const driverUser2 = await prisma.user.create({
    data: {
      email: 'driver2@delivery.com',
      password: hashedPassword,
      firstName: 'Sarah',
      lastName: 'Brown',
      phone: '+1234567897',
      role: UserRole.DRIVER,
      isActive: true,
      emailVerified: true,
    },
  });

  const driver2 = await prisma.driverProfile.create({
    data: {
      userId: driverUser2.id,
      licenseNumber: 'DL789012',
      vehicleType: 'Motorcycle',
      vehiclePlate: 'XYZ-5678',
      status: DriverStatus.AVAILABLE,
      currentLatitude: 40.7282,
      currentLongitude: -73.7949,
      rating: 4.6,
      totalDeliveries: 80,
      isVerified: true,
    },
  });
  console.log('Created verified driver:', driverUser2.email);

  // Create a pending driver (not yet verified)
  const driverUser3 = await prisma.user.create({
    data: {
      email: 'driver3@delivery.com',
      password: hashedPassword,
      firstName: 'Tom',
      lastName: 'Davis',
      phone: '+1234567898',
      role: UserRole.DRIVER,
      isActive: true,
      emailVerified: true,
    },
  });

  await prisma.driverProfile.create({
    data: {
      userId: driverUser3.id,
      licenseNumber: 'DL345678',
      vehicleType: 'Bicycle',
      vehiclePlate: 'BIKE-001',
      status: DriverStatus.OFFLINE,
      isVerified: false, // Pending verification
    },
  });
  console.log('Created pending driver:', driverUser3.email);

  // Create sample orders
  const menuItems1 = restaurant1.categories.flatMap((c) => c.items);
  const customerAddress = customer1.addresses[0];

  // Order 1 - Delivered
  const order1 = await prisma.order.create({
    data: {
      orderNumber: 'ORD202401010001',
      userId: customer1.id,
      restaurantId: restaurant1.id,
      addressId: customerAddress.id,
      type: OrderType.IMMEDIATE,
      status: OrderStatus.DELIVERED,
      subtotal: 31.98,
      deliveryFee: 4.99,
      tax: 2.56,
      total: 39.53,
      specialInstructions: 'Please ring doorbell',
      items: {
        create: [
          {
            menuItemId: menuItems1[0].id, // Bruschetta
            quantity: 1,
            unitPrice: 8.99,
            totalPrice: 8.99,
          },
          {
            menuItemId: menuItems1[2].id, // Spaghetti Carbonara
            quantity: 1,
            unitPrice: 16.99,
            totalPrice: 16.99,
          },
          {
            menuItemId: menuItems1[8].id, // Tiramisu
            quantity: 1,
            unitPrice: 8.99,
            totalPrice: 8.99,
          },
        ],
      },
    },
  });

  // Create delivery for order1
  await prisma.delivery.create({
    data: {
      orderId: order1.id,
      driverId: driver1.id,
      status: 'DELIVERED',
      pickupTime: new Date(Date.now() - 3600000), // 1 hour ago
      deliveredTime: new Date(Date.now() - 3000000), // 50 minutes ago
      estimatedTime: 30,
      driverEarnings: 3.99,
      platformFee: 1.0,
    },
  });
  console.log('Created delivered order:', order1.orderNumber);

  // Order 2 - In Progress
  const order2 = await prisma.order.create({
    data: {
      orderNumber: 'ORD202401010002',
      userId: customer1.id,
      restaurantId: restaurant1.id,
      addressId: customerAddress.id,
      type: OrderType.IMMEDIATE,
      status: OrderStatus.PREPARING,
      subtotal: 14.99,
      deliveryFee: 4.99,
      tax: 1.20,
      total: 21.18,
      items: {
        create: [
          {
            menuItemId: menuItems1[5].id, // Margherita Pizza
            quantity: 1,
            unitPrice: 14.99,
            totalPrice: 14.99,
          },
        ],
      },
    },
  });
  console.log('Created in-progress order:', order2.orderNumber);

  // Order 3 - Pending
  const menuItems2 = restaurant2.categories.flatMap((c) => c.items);
  const order3 = await prisma.order.create({
    data: {
      orderNumber: 'ORD202401010003',
      userId: customer2.id,
      restaurantId: restaurant2.id,
      addressId: customer2.addresses[0].id,
      type: OrderType.IMMEDIATE,
      status: OrderStatus.PENDING,
      subtotal: 25.98,
      deliveryFee: 4.99,
      tax: 2.08,
      total: 33.05,
      items: {
        create: [
          {
            menuItemId: menuItems2[2].id, // Kung Pao Chicken
            quantity: 1,
            unitPrice: 15.99,
            totalPrice: 15.99,
          },
          {
            menuItemId: menuItems2[1].id, // Dumplings
            quantity: 1,
            unitPrice: 9.99,
            totalPrice: 9.99,
          },
        ],
      },
    },
  });
  console.log('Created pending order:', order3.orderNumber);

  // Create a review
  await prisma.review.create({
    data: {
      userId: customer1.id,
      orderId: order1.id,
      restaurantId: restaurant1.id,
      rating: 5,
      comment: 'Excellent food and fast delivery! The carbonara was perfect.',
    },
  });
  console.log('Created review for order:', order1.orderNumber);

  console.log('\n========================================');
  console.log('Database seed completed successfully!');
  console.log('========================================\n');
  console.log('Test Accounts:');
  console.log('----------------------------------------');
  console.log('Admin:');
  console.log('  Email: admin@fooddelivery.com');
  console.log('  Password: password123');
  console.log('');
  console.log('Customers:');
  console.log('  Email: customer1@example.com');
  console.log('  Email: customer2@example.com');
  console.log('  Password: password123');
  console.log('');
  console.log('Restaurant Owners:');
  console.log('  Email: owner1@restaurant.com (Mario\'s Italian Kitchen)');
  console.log('  Email: owner2@restaurant.com (Golden Dragon)');
  console.log('  Email: owner3@restaurant.com (Burger Palace - Pending)');
  console.log('  Password: password123');
  console.log('');
  console.log('Drivers:');
  console.log('  Email: driver1@delivery.com (Verified)');
  console.log('  Email: driver2@delivery.com (Verified)');
  console.log('  Email: driver3@delivery.com (Pending)');
  console.log('  Password: password123');
  console.log('----------------------------------------\n');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { TrackingService } from './tracking.service';
import { LocationUpdateDto } from './dto/location-update.dto';
import { WsJwtGuard } from './guards/ws-jwt.guard';

/**
 * WebSocket Gateway for real-time order tracking
 * Handles order status updates and driver location broadcasts
 */
@WebSocketGateway({
  cors: {
    origin: [
      'http://localhost:3000',
      'http://localhost:3002',
      process.env.FRONTEND_URL,
      process.env.ADMIN_URL,
    ].filter(Boolean),
    credentials: true,
  },
  namespace: 'tracking',
})
export class TrackingGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(TrackingGateway.name);
  private readonly connectedClients = new Map<string, string>(); // socketId -> userId

  constructor(private trackingService: TrackingService) {}

  /**
   * Handle client connection
   */
  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  /**
   * Handle client disconnection
   */
  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
    this.connectedClients.delete(client.id);
  }

  /**
   * Subscribe to order updates
   * Client joins a room specific to their order
   */
  @SubscribeMessage('order:subscribe')
  async handleOrderSubscribe(
    @MessageBody() data: { orderId: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const { orderId } = data;

      // Join order-specific room
      await client.join(`order:${orderId}`);

      this.logger.log(
        `Client ${client.id} subscribed to order updates for ${orderId}`,
      );

      // Send current order tracking data
      const trackingData = await this.trackingService.getOrderTracking(orderId);

      if (trackingData) {
        client.emit('order:tracking-data', trackingData);
      }

      return { success: true, message: 'Subscribed to order updates' };
    } catch (error) {
      this.logger.error(`Error subscribing to order: ${error.message}`);
      return { success: false, message: error.message };
    }
  }

  /**
   * Unsubscribe from order updates
   */
  @SubscribeMessage('order:unsubscribe')
  async handleOrderUnsubscribe(
    @MessageBody() data: { orderId: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const { orderId } = data;

      await client.leave(`order:${orderId}`);

      this.logger.log(
        `Client ${client.id} unsubscribed from order ${orderId}`,
      );

      return { success: true, message: 'Unsubscribed from order updates' };
    } catch (error) {
      this.logger.error(`Error unsubscribing from order: ${error.message}`);
      return { success: false, message: error.message };
    }
  }

  /**
   * Driver updates their location (requires authentication)
   */
  @UseGuards(WsJwtGuard)
  @SubscribeMessage('driver:location-update')
  async handleDriverLocationUpdate(
    @MessageBody() locationDto: LocationUpdateDto & { driverId: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const { driverId, latitude, longitude } = locationDto;

      // Update driver location in database
      await this.trackingService.updateDriverLocation(
        driverId,
        latitude,
        longitude,
      );

      // Get active delivery for this driver
      const activeDelivery =
        await this.trackingService.getActiveDelivery(driverId);

      if (activeDelivery) {
        // Broadcast location update to clients tracking this order
        const orderId = activeDelivery.orderId;
        this.broadcastDriverLocation(orderId, driverId, latitude, longitude);
      }

      return { success: true, message: 'Location updated' };
    } catch (error) {
      this.logger.error(`Error updating driver location: ${error.message}`);
      return { success: false, message: error.message };
    }
  }

  /**
   * Broadcast order status update to all subscribed clients
   * Called from OrdersService when order status changes
   */
  broadcastOrderStatusUpdate(
    orderId: string,
    orderNumber: string,
    status: string,
  ) {
    const updateData = {
      orderId,
      orderNumber,
      status,
      timestamp: new Date(),
    };

    this.server.to(`order:${orderId}`).emit('order:status-update', updateData);

    this.logger.log(
      `Broadcasted status update for order ${orderNumber}: ${status}`,
    );
  }

  /**
   * Broadcast driver location update
   */
  private broadcastDriverLocation(
    orderId: string,
    driverId: string,
    latitude: number,
    longitude: number,
  ) {
    const locationData = {
      orderId,
      driverId,
      latitude,
      longitude,
      timestamp: new Date(),
    };

    this.server
      .to(`order:${orderId}`)
      .emit('driver:location-update', locationData);

    this.logger.debug(`Broadcasted driver location for order ${orderId}`);
  }

  /**
   * Broadcast delivery assignment
   */
  broadcastDeliveryAssignment(
    orderId: string,
    driverId: string,
    driverName: string,
  ) {
    const assignmentData = {
      orderId,
      driverId,
      driverName,
      timestamp: new Date(),
    };

    this.server
      .to(`order:${orderId}`)
      .emit('delivery:driver-assigned', assignmentData);

    this.logger.log(`Broadcasted driver assignment for order ${orderId}`);
  }

  /**
   * Broadcast estimated delivery time update
   */
  broadcastEstimatedTimeUpdate(orderId: string, estimatedMinutes: number) {
    const timeData = {
      orderId,
      estimatedMinutes,
      timestamp: new Date(),
    };

    this.server
      .to(`order:${orderId}`)
      .emit('delivery:estimated-time-update', timeData);

    this.logger.log(
      `Broadcasted estimated time update for order ${orderId}: ${estimatedMinutes} minutes`,
    );
  }
}

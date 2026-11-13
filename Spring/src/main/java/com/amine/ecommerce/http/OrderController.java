package com.amine.ecommerce.http;

import com.amine.ecommerce.dto.order.CreateOrder;
import com.amine.ecommerce.dto.order.OrderResponse;
import com.amine.ecommerce.dto.order.UpdateOrderStatus;
import com.amine.ecommerce.entities.Order;
import com.amine.ecommerce.response.GlobalResponse;
import com.amine.ecommerce.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/orders/v1")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService){
        this.orderService = orderService;
    }
    @PostMapping
    public ResponseEntity<GlobalResponse<Order>> create(@Valid @RequestBody CreateOrder request) {
        Order order = orderService.CreateOneOrder(request);
        return new ResponseEntity<>(new GlobalResponse<>(order), HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<GlobalResponse<List<Order>>> findAll() {
        List<Order> orders = orderService.findAllOrder();
        return new ResponseEntity<>(new GlobalResponse<>(orders), HttpStatus.OK);
    }

    @GetMapping("/{id}")
    public ResponseEntity<GlobalResponse<Order>> findById(@PathVariable UUID id) {
        Order order = orderService.findById(id);
        return new ResponseEntity<>(new GlobalResponse<>(order), HttpStatus.OK);
    }

    @PutMapping("/{id}/confirm")
    public ResponseEntity<GlobalResponse<Order>> confirmOrder(@PathVariable UUID id) {
        Order order = orderService.confirmOrder(id);
        return new ResponseEntity<>(new GlobalResponse<>(order), HttpStatus.OK);
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<GlobalResponse<Order>> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateOrderStatus request
    ) {
        Order order = orderService.updateStatus(id, request.status());
        return new ResponseEntity<>(new GlobalResponse<>(order), HttpStatus.OK);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteById(@PathVariable UUID id) {
        orderService.deleteById(id);
        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<GlobalResponse<Order>> cancelOrder(
            @PathVariable UUID id
    ) {
        Order order = orderService.cancelOrder(id);

        return new ResponseEntity<>(
                new GlobalResponse<>(order),
                HttpStatus.OK
        );
    }
    @GetMapping("/{id}/All")
    public ResponseEntity<GlobalResponse<List<OrderResponse>>> findAllOrder(@PathVariable UUID id) {
        return new ResponseEntity<>(new GlobalResponse<>(orderService.findAllOrderId(id)), HttpStatus.OK);
    }
}

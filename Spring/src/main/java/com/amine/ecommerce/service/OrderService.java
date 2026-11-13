package com.amine.ecommerce.service;


import com.amine.ecommerce.dto.order.CreateOrder;
import com.amine.ecommerce.dto.order.OrderResponse;
import com.amine.ecommerce.entities.Client;
import com.amine.ecommerce.entities.Order;
import com.amine.ecommerce.entities.Product;
import com.amine.ecommerce.entities.Enums.OrderStatus;
import com.amine.ecommerce.repository.ClientRepository;
import com.amine.ecommerce.repository.OrderRepository;
import com.amine.ecommerce.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.amine.ecommerce.response.CustomResponseException;

import java.util.*;
import java.util.stream.Collectors;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {


    private final OrderRepository OrderRepository;

    private final ProductRepository ProductRepository;

    private final ClientRepository ClientRepository;


    public  OrderService (
            OrderRepository OrderRepository,
            ProductRepository ProductRepository,
            ClientRepository ClientRepository
    ) {
        this.ClientRepository = ClientRepository;
        this.ProductRepository = ProductRepository;
        this.OrderRepository = OrderRepository;
    }

    @Transactional
    public Order CreateOneOrder(CreateOrder request) {

        Client client = ClientRepository.findById(request.user())
                .orElseThrow(() ->
                        CustomResponseException.ResourceNotFound("User not found")
                );

        // Group products by ID to calculate requested quantity
        Map<UUID, Long> quantities = request.products()
                .stream()
                .collect(Collectors.groupingBy(
                        p -> p.id(),
                        LinkedHashMap::new,
                        Collectors.counting()
                ));

        List<Product> products = new ArrayList<>();
        List<Product> updatedProducts = new ArrayList<>();

        double total = 0;

        for (Map.Entry<UUID, Long> entry : quantities.entrySet()) {

            UUID productId = entry.getKey();
            int quantity = entry.getValue().intValue();

            Product product = ProductRepository.findById(productId)
                    .orElseThrow(() ->
                            CustomResponseException.ResourceNotFound(
                                    "Product not found: " + productId
                            )
                    );

            // Check stock
            if (product.getStock() < quantity) {
                throw CustomResponseException.ResourceNotFound(
                        "Insufficient stock for product: " + product.getName()
                );
            }

            // Decrease stock
            product.setStock(product.getStock() - quantity);

            updatedProducts.add(product);

            // Keep repeated products in order
            for (int i = 0; i < quantity; i++) {
                products.add(product);
                total += product.getPrice();
            }
        }

        // Save updated stock
        ProductRepository.saveAll(updatedProducts);

        // Create order
        Order order = new Order();
        order.setClient(client);
        order.setProducts(products);
        order.setTotalPrice(total);
        order.setStatus("PENDING");
        order.setCreatedAt(new Date());

        return OrderRepository.save(order);
    }


    @Transactional
    public Order cancelOrder(UUID id) {
        Order order = findById(id);

        if (!"PENDING".equalsIgnoreCase(order.getStatus())
                && !"CONFIRMED".equalsIgnoreCase(order.getStatus())) {
            throw CustomResponseException.ResourceNotFound(
                    "This order cannot be cancelled because it is already shipped or delivered"
            );
        }

        // Restore product stock
        for (Product product : order.getProducts()) {
            product.setStock(product.getStock() + 1);
        }

        ProductRepository.saveAll(order.getProducts());

        order.setStatus("CANCELLED");

        return OrderRepository.save(order);
    }

    public List<Order> findAllOrder() {
        return OrderRepository.findAll();
    }

    public Order findById(UUID Id) {
        return OrderRepository.findById(Id)
                .orElseThrow(
                        () -> CustomResponseException.ResourceNotFound("Order with id : " + Id + " Not Found")
                );
    }

    public Order confirmOrder(UUID id) {
        Order order = findById(id);
        if ("PENDING".equalsIgnoreCase(order.getStatus())) {
            order.setStatus("CONFIRMED");
            return OrderRepository.save(order);
        }
        return order;
    }

    public Order updateStatus(UUID id, OrderStatus orderStatus) {
        Order order = findById(id);
        order.setStatus(orderStatus.name());
        return OrderRepository.save(order);
    }

    public void deleteById(UUID Id) {
        if (!OrderRepository.existsById(Id)) {
            throw CustomResponseException.ResourceNotFound("Order with id : " + Id + " Not Found");
        }
        OrderRepository.deleteById(Id);
    }


    private OrderResponse toResponse(Order order) {
        // Ila nfs l produit mkrrr f l commande, kan-jem3oh w kan7sbo quantité
        Map<UUID, List<Product>> grouped = order.getProducts().stream()
                .collect(Collectors.groupingBy(Product::getId, LinkedHashMap::new, Collectors.toList()));

        List<OrderResponse.ProductItem> products = grouped.values().stream()
                .map(group -> {
                    Product p = group.get(0);
                    return new OrderResponse.ProductItem(
                            p.getId(),
                            p.getName(),
                            p.getCategory(),
                            p.getPrice(),
                            p.getImages() == null ? List.of() : List.copyOf(p.getImages()),
                            p.getSTATUS(),
                            group.size()
                    );
                })
                .toList();

        Client c = order.getClient();

        return new OrderResponse(
                order.getId(),
                order.getCreatedAt().toInstant(),
                products,
                c.getId(),
                new OrderResponse.ClientInfo(c.getId(), c.getUsername(), c.getFirstName(), c.getLastName()),
                order.getTotalPrice(),
                order.getStatus()
        );
    }

    public List<OrderResponse> findAllOrderId(UUID id) {
        return OrderRepository.findAllByClientId(id)
                .stream()
                .map(this::toResponse)
                .toList();
    }

}

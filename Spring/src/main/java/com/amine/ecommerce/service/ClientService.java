package com.amine.ecommerce.service;

import com.amine.ecommerce.Config.JwtHelper;
import com.amine.ecommerce.dto.client.CreateClient;
import com.amine.ecommerce.dto.client.LoginRequest;
import com.amine.ecommerce.dto.client.Update;
import com.amine.ecommerce.entities.Client;
import com.amine.ecommerce.entities.Enums.Role;
import com.amine.ecommerce.repository.ClientRepository;
import com.amine.ecommerce.repository.CartRepository;
import com.amine.ecommerce.repository.OrderRepository;
import com.amine.ecommerce.response.CustomResponseException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ClientService  {

    private final ClientRepository clientRepository;
    private final CartRepository cartRepository;
    private final OrderRepository orderRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager AuthenticationManager;
    private final JwtHelper JwtHelper;

    public ClientService(
            ClientRepository clientRepository,
            CartRepository cartRepository,
            OrderRepository orderRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager AuthenticationManager,
            JwtHelper JwtHelper
    ){

        this.AuthenticationManager = AuthenticationManager;
        this.cartRepository = cartRepository;
        this.clientRepository = clientRepository;
        this.orderRepository = orderRepository;
        this.passwordEncoder = passwordEncoder;
        this.JwtHelper = JwtHelper;
    }



    public Client createClient(CreateClient request) {

        Client client = new Client();

        client.setUsername(request.username());
        client.setPassword(passwordEncoder.encode(request.password()));
        client.setRole(Role.USER);

        return clientRepository.save(client);
    }


    public String login(LoginRequest request) {

        AuthenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.username(),
                        request.password()
                )
        );

        Client client = clientRepository.findByUsername(request.username())
                .orElseThrow(CustomResponseException::badCredentials);

        Map<String,Object> customClaims = new HashMap<>();
        customClaims.put("userId",client.getId());
        customClaims.put("role",client.getRole().name());
        return JwtHelper.generateToken(customClaims,client);

    }

    public Client UpdateById(UUID id, Update request) {

        Client client = clientRepository.findById(id)
                .orElseThrow(() ->
                        CustomResponseException.ResourceNotFound("Client with id : " + id + " Not Found")
                );

        client.setAddras(request.address());
        client.setFirstName(request.firstName());
        client.setLastName(request.lastName());
        if (request.age() != null) {
            client.setAge(request.age());
        }
        client.setAvatar(request.avatar());
        client.setEmail(request.email());
        client.setPhone(request.phone());
        if (request.dateCreate() != null) {
            client.setDateCreate(request.dateCreate());
        }

        return clientRepository.save(client);
    }


    public Client findById(UUID id){
        return clientRepository.findById(id).orElseThrow(()->
                CustomResponseException.ResourceNotFound("Client with id : " + id + " Not Found")
        );
    }

    public List<Client> findAll() {
        return clientRepository.findAll();
    }

    public Client updateRole(UUID id, Role role, UUID authenticatedAdminId) {
        if (id.equals(authenticatedAdminId)) {
            throw new AccessDeniedException("You cannot change your own role");
        }

        Client client = findById(id);
        client.setRole(role);
        return clientRepository.save(client);
    }

    @Transactional
    public void deleteClient(UUID id, UUID authenticatedAdminId) {
        if (id.equals(authenticatedAdminId)) {
            throw new AccessDeniedException("You cannot delete your own account");
        }

        Client client = findById(id);
        cartRepository.deleteAll(cartRepository.findAllByClientId(id));
        orderRepository.deleteAll(orderRepository.findAllByClientId(id));
        clientRepository.delete(client);
    }
}
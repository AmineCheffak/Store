package com.amine.ecommerce.http;

import com.amine.ecommerce.dto.client.CreateClient;
import com.amine.ecommerce.dto.client.ClientSummary;
import com.amine.ecommerce.dto.client.LoginRequest;
import com.amine.ecommerce.dto.client.Update;
import com.amine.ecommerce.dto.client.UpdateRole;
import com.amine.ecommerce.entities.Client;
import com.amine.ecommerce.service.ClientService;
import jakarta.validation.Valid;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import com.amine.ecommerce.response.GlobalResponse;
import java.util.UUID;
import java.util.List;

@RestController
@RequestMapping("/auth/v1")
public class AuthController {

    private final ClientService clientService;


    public AuthController(ClientService clientService){
        this.clientService = clientService;
    }
    @GetMapping({"", "/"})
    public ResponseEntity<GlobalResponse<List<ClientSummary>>> findAll() {
        List<ClientSummary> clients = clientService.findAll().stream()
                .map(client -> new ClientSummary(
                        client.getId(),
                        client.getUsername(),
                        client.getFirstName(),
                        client.getLastName(),
                        client.getEmail(),
                        client.getPhone(),
                        client.getAge(),
                        client.getAddras(),
                        client.getAvatar(),
                        client.getDateCreate(),
                        client.getRole().name()
                ))
                .toList();
        return new ResponseEntity<>(new GlobalResponse<>(clients), HttpStatus.OK);
    }


    @PostMapping("/register")
    public ResponseEntity<GlobalResponse<Client>> register(
            @Valid @RequestBody CreateClient request) {
        Client client = clientService.createClient(request);
        return new ResponseEntity<>(new GlobalResponse<>(client), HttpStatus.CREATED);
    }


    @PostMapping("/login")
    public ResponseEntity<GlobalResponse<String>> register(
            @Valid @RequestBody LoginRequest request) {

        String token = clientService.login(request);

        return new ResponseEntity<>(new GlobalResponse<>(token), HttpStatus.CREATED);
    }


    @PutMapping("/{Id}")
    public ResponseEntity<GlobalResponse<Client>> UpdateById(
            @PathVariable UUID Id,
            @Valid @RequestBody Update request,
            @AuthenticationPrincipal Client authenticatedClient
    ){
        if (!Id.equals(authenticatedClient.getId())) {
            throw new AccessDeniedException("You can only update your own profile");
        }
        return new ResponseEntity<>(
                new GlobalResponse<>(
                        clientService.UpdateById(Id,request)
                ),HttpStatus.CREATED
        );
    }

    @PatchMapping("/{Id}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<GlobalResponse<ClientSummary>> updateRole(
            @PathVariable UUID Id,
            @Valid @RequestBody UpdateRole request,
            @AuthenticationPrincipal Client authenticatedClient
    ) {
        Client updatedClient = clientService.updateRole(Id, request.role(), authenticatedClient.getId());
        return new ResponseEntity<>(
                new GlobalResponse<>(toSummary(updatedClient)),
                HttpStatus.OK
        );
    }

    @DeleteMapping("/{Id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteClient(
            @PathVariable UUID Id,
            @AuthenticationPrincipal Client authenticatedClient
    ) {
        clientService.deleteClient(Id, authenticatedClient.getId());
        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }

    private ClientSummary toSummary(Client client) {
        return new ClientSummary(
                client.getId(),
                client.getUsername(),
                client.getFirstName(),
                client.getLastName(),
                client.getEmail(),
                client.getPhone(),
                client.getAge(),
                client.getAddras(),
                client.getAvatar(),
                client.getDateCreate(),
                client.getRole().name()
        );
    }

    @GetMapping("/{Id}")
    public ResponseEntity<GlobalResponse<Client>> findById(@PathVariable UUID Id){
        return new ResponseEntity<>(new GlobalResponse<>(clientService.findById(Id)),HttpStatus.OK);
    }


}
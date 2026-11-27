package com.indusind.gateway.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaForwardingController {
    @GetMapping(value = {
            "/login",
            "/customer",
            "/customer/**",
            "/admin",
            "/admin/**",
            "/register",
            "/dashboard",
            "/transactions",
            "/transfer"
    })
    public String forwardToSpa() {
        return "forward:/index.html";
    }
}

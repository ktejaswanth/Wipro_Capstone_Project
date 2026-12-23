package com.stockpilot.auth.config;

import com.stockpilot.auth.domain.UserAccount;
import com.stockpilot.auth.repository.UserAccountRepository;
import com.stockpilot.auth.service.AccountEvents;
import com.stockpilot.common.security.Role;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Creates one demo account per role on an empty database. */
@Slf4j
@Component
@RequiredArgsConstructor
public class AccountSeeder implements ApplicationRunner {

    private final UserAccountRepository accounts;
    private final PasswordEncoder passwordEncoder;
    private final AccountEvents events;

    @Value("${app.seed.demo-users}")
    private boolean seedDemoUsers;

    @Value("${app.seed.demo-password}")
    private String demoPassword;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (seedDemoUsers && !accounts.existsByRole(Role.ADMIN)) {
            create("Asha Admin", "admin@stockpilot.local", Role.ADMIN);
            create("Manoj Manager", "manager@stockpilot.local", Role.MANAGER);
            create("Esha Employee", "employee@stockpilot.local", Role.EMPLOYEE);
            log.info("Demo accounts created");
        }
        // Lets the user service catch up if it missed earlier messages.
        accounts.findAll().forEach(account -> events.publish(account, false));
    }

    private void create(String name, String email, Role role) {
        if (!accounts.existsByEmailIgnoreCase(email)) {
            accounts.save(new UserAccount(name, email, passwordEncoder.encode(demoPassword), role));
        }
    }
}

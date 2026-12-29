package com.stockpilot.inventory.web;

import com.stockpilot.inventory.dto.ReportDtos.AbcRow;
import com.stockpilot.inventory.dto.ReportDtos.DeadStockRow;
import com.stockpilot.inventory.dto.ReportDtos.ForecastRow;
import com.stockpilot.inventory.dto.ReportDtos.Summary;
import com.stockpilot.inventory.dto.ReportDtos.TrendPoint;
import com.stockpilot.inventory.dto.ReportDtos.Valuation;
import com.stockpilot.inventory.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/inventory/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reports;

    @GetMapping("/summary")
    public Summary summary() {
        return reports.summary();
    }

    @GetMapping("/valuation")
    public Valuation valuation() {
        return reports.valuation();
    }

    @GetMapping("/trend")
    public List<TrendPoint> trend(@RequestParam(defaultValue = "30") int days) {
        return reports.trend(days);
    }

    @GetMapping("/abc")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<AbcRow> abc() {
        return reports.abcAnalysis();
    }

    @GetMapping("/forecast")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<ForecastRow> forecast(@RequestParam(defaultValue = "30") int days) {
        return reports.forecast(days);
    }

    @GetMapping("/dead-stock")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<DeadStockRow> deadStock(@RequestParam(defaultValue = "30") int days) {
        return reports.deadStock(days);
    }
}

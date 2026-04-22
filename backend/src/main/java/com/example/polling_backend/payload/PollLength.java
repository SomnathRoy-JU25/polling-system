package com.example.polling_backend.payload;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;

public class PollLength {
    @NotNull
    @Max(14)
    private Integer days;

    @NotNull
    @Max(23)
    private Integer hours;

    public Integer getDays() {
        return days;
    }

    public void setDays(Integer days) {
        this.days = days;
    }

    public Integer getHours() {
        return hours;
    }

    public void setHours(Integer hours) {
        this.hours = hours;
    }
}

package com.smartstudyplanner.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "students")
public class Student {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    private String email;

    private int dailyStudyHours;

    // Constructors
    public Student() {}

    public Student(String name, String email, int dailyStudyHours) {
        this.name = name;
        this.email = email;
        this.dailyStudyHours = dailyStudyHours;
    }

    // Getters & Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public int getDailyStudyHours() {
        return dailyStudyHours;
    }

    public void setDailyStudyHours(int dailyStudyHours) {
        this.dailyStudyHours = dailyStudyHours;
    }
}

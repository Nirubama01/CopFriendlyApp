-- Schema for Cop Friendly App (E-Seva)

CREATE TABLE Citizen (
  Citizen_ID      NUMBER PRIMARY KEY,
  Name            VARCHAR2(100) NOT NULL,
  Phone           VARCHAR2(20) UNIQUE NOT NULL,
  Address         VARCHAR2(255),
  PasswordHash    VARCHAR2(255) NOT NULL,
  Is_Deleted      NUMBER(1) DEFAULT 0
);

CREATE TABLE Police_Station (
  Station_ID      NUMBER PRIMARY KEY,
  Name            VARCHAR2(120) NOT NULL,
  Location        VARCHAR2(255)
);

CREATE TABLE Police_Officer (
  Officer_ID    NUMBER PRIMARY KEY,
  Name          VARCHAR2(100) NOT NULL,
  Rank          VARCHAR2(50),
  Station_ID    NUMBER REFERENCES Police_Station(Station_ID),
  Phone         VARCHAR2(20) UNIQUE,
  PasswordHash  VARCHAR2(255) NOT NULL
);

CREATE TABLE Complaint (
  Complaint_ID    NUMBER PRIMARY KEY,
  Citizen_ID      NUMBER REFERENCES Citizen(Citizen_ID),
  Complaint_Type  VARCHAR2(100),
  Status          VARCHAR2(40),
  Details         VARCHAR2(1000),
  Created_At      TIMESTAMP DEFAULT SYSTIMESTAMP
);

CREATE TABLE FIR (
  FIR_ID        NUMBER PRIMARY KEY,
  Complaint_ID  NUMBER REFERENCES Complaint(Complaint_ID),
  Officer_ID    NUMBER REFERENCES Police_Officer(Officer_ID),
  FIR_Date      TIMESTAMP,
  Details       VARCHAR2(2000)
);

CREATE TABLE Emergency_Request (
  SOS_ID      NUMBER PRIMARY KEY,
  Citizen_ID  NUMBER REFERENCES Citizen(Citizen_ID),
  Time        TIMESTAMP,
  Status      VARCHAR2(40) DEFAULT 'Pending',
  Action_Notes VARCHAR2(1000),
  Acted_At    TIMESTAMP
);

CREATE TABLE Criminal_Record (
  Criminal_ID    NUMBER PRIMARY KEY,
  Name           VARCHAR2(100) NOT NULL,
  Crime_History  VARCHAR2(2000)
);

CREATE TABLE Admin_User (
  Admin_ID      NUMBER PRIMARY KEY,
  Username      VARCHAR2(50) UNIQUE NOT NULL,
  Name          VARCHAR2(100),
  PasswordHash  VARCHAR2(255) NOT NULL
);

CREATE SEQUENCE Citizen_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE Complaint_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE Officer_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE Station_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE FIR_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE SOS_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE Complaint_Log (
  Log_ID        NUMBER PRIMARY KEY,
  Complaint_ID  NUMBER,
  Old_Status    VARCHAR2(40),
  New_Status    VARCHAR2(40),
  Changed_At    TIMESTAMP DEFAULT SYSTIMESTAMP
);

CREATE SEQUENCE Complaint_Log_seq START WITH 1 INCREMENT BY 1;

CREATE OR REPLACE TRIGGER trg_complaint_status_log
AFTER UPDATE OF Status ON Complaint
FOR EACH ROW
WHEN (OLD.Status IS NOT NULL AND NEW.Status IS NOT NULL AND OLD.Status <> NEW.Status)
BEGIN
  INSERT INTO Complaint_Log (Log_ID, Complaint_ID, Old_Status, New_Status)
  VALUES (
    Complaint_Log_seq.NEXTVAL,
    :OLD.Complaint_ID,
    :OLD.Status,
    :NEW.Status
  );
END;
/

CREATE OR REPLACE FUNCTION fn_fir_count_per_officer(p_officer_id IN NUMBER)
  RETURN NUMBER
IS
  v_count NUMBER;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM FIR
  WHERE Officer_ID = p_officer_id;

  RETURN v_count;
END;
/

CREATE OR REPLACE PROCEDURE pr_assign_officer(
  p_complaint_id IN NUMBER,
  p_officer_id   OUT NUMBER
) AS
BEGIN
  SELECT Officer_ID
  INTO p_officer_id
  FROM (
    SELECT o.Officer_ID,
           NVL(fn_fir_count_per_officer(o.Officer_ID), 0) AS load_score
    FROM Police_Officer o
    ORDER BY load_score ASC
  )
  WHERE ROWNUM = 1;

  UPDATE Complaint
  SET Status = 'Assigned'
  WHERE Complaint_ID = p_complaint_id;
END;
/


-- ============================================================
-- USERS & AUTH
-- ============================================================
CREATE TABLE IF NOT EXISTS companies (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    plan VARCHAR(50) DEFAULT 'basic',
    wallet_balance DECIMAL(12,4) DEFAULT 0.00,
    per_minute_rate DECIMAL(8,4) DEFAULT 0.50,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id VARCHAR(36) REFERENCES companies(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    plain_password VARCHAR(255),
    role VARCHAR(50) DEFAULT 'agent',  -- admin, supervisor, agent
    extension VARCHAR(20),
    sip_username VARCHAR(100),
    sip_password VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    is_verified BOOLEAN DEFAULT false,
    verification_token VARCHAR(255),
    last_login TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- CONTACTS / PHONEBOOK
-- ============================================================
CREATE TABLE IF NOT EXISTS contacts (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id VARCHAR(36) REFERENCES companies(id) ON DELETE CASCADE,
    client_id VARCHAR(100),
    name VARCHAR(255),
    number VARCHAR(20) NOT NULL,
    state VARCHAR(100),
    city VARCHAR(100),
    other1 VARCHAR(255),
    other2 VARCHAR(255),
    other3 VARCHAR(255),
    other4 VARCHAR(255),
    other5 VARCHAR(255),
    other6 VARCHAR(255),
    other7 VARCHAR(255),
    other8 VARCHAR(255),
    other9 VARCHAR(255),
    other10 VARCHAR(255),
    is_dnc BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_contacts_company (company_id),
    INDEX idx_contacts_number (number)
);

-- ============================================================
-- CAMPAIGNS (Voice Broadcasting)
-- ============================================================
CREATE TABLE IF NOT EXISTS campaigns (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id VARCHAR(36) REFERENCES companies(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) DEFAULT 'broadcast', -- broadcast, autodialer, predictive
    status VARCHAR(50) DEFAULT 'stopped',  -- running, stopped, paused, completed
    audio_file VARCHAR(500),              -- path to broadcast audio
    delay_seconds INTEGER DEFAULT 1,
    slot_count INTEGER DEFAULT 1,
    stop_time TIME,
    total_contacts INTEGER DEFAULT 0,
    dialed_count INTEGER DEFAULT 0,
    answered_count INTEGER DEFAULT 0,
    no_answer_count INTEGER DEFAULT 0,
    busy_count INTEGER DEFAULT 0,
    failed_count INTEGER DEFAULT 0,
    created_by VARCHAR(36) REFERENCES users(id),
    started_at TIMESTAMP NULL DEFAULT NULL,
    stopped_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_campaigns_company (company_id),
    INDEX idx_campaigns_status (status)
);

-- ============================================================
-- CAMPAIGN CONTACTS
-- ============================================================
CREATE TABLE IF NOT EXISTS campaign_contacts (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    campaign_id VARCHAR(36) REFERENCES campaigns(id) ON DELETE CASCADE,
    company_id VARCHAR(36) REFERENCES companies(id) ON DELETE CASCADE,
    contact_id VARCHAR(36) REFERENCES contacts(id) ON DELETE SET NULL,
    client_id VARCHAR(100),
    name VARCHAR(255),
    number VARCHAR(20) NOT NULL,
    other6 VARCHAR(255),
    status VARCHAR(50) DEFAULT 'pending',  -- pending, dialing, answered, no_answer, busy, failed
    dialed_at TIMESTAMP NULL DEFAULT NULL,
    call_duration INTEGER DEFAULT 0,
    disposition VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_campaign_contacts_campaign (campaign_id),
    INDEX idx_campaign_contacts_status (status)
);

-- ============================================================
-- CALL LOGS (CDR - Call Detail Records)
-- ============================================================
CREATE TABLE IF NOT EXISTS call_logs (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id VARCHAR(36) REFERENCES companies(id) ON DELETE CASCADE,
    user_id VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL,
    campaign_id VARCHAR(36) REFERENCES campaigns(id) ON DELETE SET NULL,
    terminal_no INTEGER DEFAULT 0,
    mode VARCHAR(20) NOT NULL,           -- inbound, outbound, missed
    caller_name VARCHAR(255),
    caller_number VARCHAR(20),
    called_number VARCHAR(20),
    client_id VARCHAR(100),
    disposition VARCHAR(100),
    duration INTEGER DEFAULT 0,          -- seconds
    recording_path VARCHAR(500),
    flag INTEGER DEFAULT 0,
    notes TEXT,
    call_start TIMESTAMP NULL DEFAULT NULL,
    call_answer TIMESTAMP NULL DEFAULT NULL,
    call_end TIMESTAMP NULL DEFAULT NULL,
    sip_call_id VARCHAR(255),
    hangup_cause VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_call_logs_company (company_id),
    INDEX idx_call_logs_created (created_at DESC),
    INDEX idx_call_logs_caller (caller_number),
    INDEX idx_call_logs_mode (mode)
);

-- ============================================================
-- IVR FLOWS
-- ============================================================
CREATE TABLE IF NOT EXISTS ivr_flows (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id VARCHAR(36) REFERENCES companies(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    did_number VARCHAR(20),
    flow_json JSON NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- DID NUMBERS
-- ============================================================
CREATE TABLE IF NOT EXISTS did_numbers (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id VARCHAR(36) REFERENCES companies(id) ON DELETE SET NULL,
    number VARCHAR(20) UNIQUE NOT NULL,
    provider VARCHAR(100),
    monthly_cost DECIMAL(8,4) DEFAULT 0,
    ivr_id VARCHAR(36) REFERENCES ivr_flows(id) ON DELETE SET NULL,
    forward_to VARCHAR(20),
    is_active BOOLEAN DEFAULT true,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- BILLING
-- ============================================================
CREATE TABLE IF NOT EXISTS billing_transactions (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id VARCHAR(36) REFERENCES companies(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,           -- recharge, deduction, refund
    amount DECIMAL(12,4) NOT NULL,
    balance_before DECIMAL(12,4),
    balance_after DECIMAL(12,4),
    description TEXT,
    call_log_id VARCHAR(36) REFERENCES call_logs(id) ON DELETE SET NULL,
    invoice_number VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_billing_company (company_id)
);

-- ============================================================
-- DIALER DISPOSITIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS dispositions (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id VARCHAR(36) REFERENCES companies(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    color VARCHAR(20) DEFAULT '#6b7280',
    is_callback BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default dispositions
INSERT IGNORE INTO dispositions (id, company_id, name, color) VALUES
    ('00000000-0000-0000-0000-000000000010', NULL, 'Interested', '#22c55e'),
    ('00000000-0000-0000-0000-000000000011', NULL, 'Not Interested', '#ef4444'),
    ('00000000-0000-0000-0000-000000000012', NULL, 'Call Back', '#f59e0b'),
    ('00000000-0000-0000-0000-000000000013', NULL, 'No Answer', '#6b7280'),
    ('00000000-0000-0000-0000-000000000014', NULL, 'Busy', '#f97316'),
    ('00000000-0000-0000-0000-000000000015', NULL, 'Wrong Number', '#8b5cf6'),
    ('00000000-0000-0000-0000-000000000016', NULL, 'DND', '#dc2626');

-- ============================================================
-- RECORDINGS
-- ============================================================
CREATE TABLE IF NOT EXISTS recordings (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id VARCHAR(36) REFERENCES companies(id) ON DELETE CASCADE,
    call_log_id VARCHAR(36) REFERENCES call_logs(id) ON DELETE CASCADE,
    filename VARCHAR(500) NOT NULL,
    file_path VARCHAR(1000) NOT NULL,
    file_size INTEGER DEFAULT 0,
    duration INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- AUDIT LOGS
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id VARCHAR(36) REFERENCES companies(id),
    user_id VARCHAR(36) REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    resource VARCHAR(100),
    resource_id VARCHAR(36),
    details JSON,
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- SEED: Demo Company & Admin User
-- ============================================================
-- Password: Admin@123 (bcrypt hash)
INSERT IGNORE INTO companies (id, name, email, phone, plan, wallet_balance)
VALUES ('00000000-0000-0000-0000-000000000001', 'Demo Company', 'demo@company.com', '9999999999', 'enterprise', 5000.00);

INSERT INTO users (id, company_id, name, email, password_hash, plain_password, role, extension, is_active, is_verified)
VALUES (
    '00000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000001',
    'Admin User',
    'admin@demo.com',
    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.',
    'Admin@123',
    'admin',
    '1001',
    true,
    true
) ON DUPLICATE KEY UPDATE is_active = true, is_verified = true, plain_password = 'Admin@123';
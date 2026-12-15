CREATE TABLE users (
    id UUID PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(180) NOT NULL,
    password VARCHAR(255) NOT NULL,
    default_currency VARCHAR(8) NOT NULL DEFAULT 'USD',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_users_email UNIQUE (email)
);

CREATE TABLE expense_groups (
    id UUID PRIMARY KEY,
    name VARCHAR(140) NOT NULL,
    description VARCHAR(400),
    category VARCHAR(32) NOT NULL,
    created_by_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_expense_groups_created_by FOREIGN KEY (created_by_id) REFERENCES users (id)
);

CREATE INDEX idx_expense_groups_created_by ON expense_groups (created_by_id);
CREATE INDEX idx_expense_groups_category ON expense_groups (category);

CREATE TABLE group_members (
    id UUID PRIMARY KEY,
    group_id UUID NOT NULL,
    user_id UUID NOT NULL,
    role VARCHAR(20) NOT NULL,
    joined_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_group_members_group FOREIGN KEY (group_id) REFERENCES expense_groups (id),
    CONSTRAINT fk_group_members_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT uk_group_members_group_user UNIQUE (group_id, user_id)
);

CREATE INDEX idx_group_members_group ON group_members (group_id);
CREATE INDEX idx_group_members_user ON group_members (user_id);

CREATE TABLE expenses (
    id UUID PRIMARY KEY,
    description VARCHAR(200) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    category VARCHAR(32) NOT NULL,
    paid_by_id UUID NOT NULL,
    group_id UUID,
    split_type VARCHAR(32) NOT NULL,
    expense_date DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_expenses_paid_by FOREIGN KEY (paid_by_id) REFERENCES users (id),
    CONSTRAINT fk_expenses_group FOREIGN KEY (group_id) REFERENCES expense_groups (id)
);

CREATE INDEX idx_expenses_group ON expenses (group_id);
CREATE INDEX idx_expenses_paid_by ON expenses (paid_by_id);
CREATE INDEX idx_expenses_date ON expenses (expense_date);

CREATE TABLE expense_splits (
    id UUID PRIMARY KEY,
    expense_id UUID NOT NULL,
    user_id UUID NOT NULL,
    owed_amount NUMERIC(12, 2) NOT NULL CHECK (owed_amount >= 0),
    CONSTRAINT fk_expense_splits_expense FOREIGN KEY (expense_id) REFERENCES expenses (id),
    CONSTRAINT fk_expense_splits_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT uk_expense_splits_expense_user UNIQUE (expense_id, user_id)
);

CREATE INDEX idx_expense_splits_expense ON expense_splits (expense_id);
CREATE INDEX idx_expense_splits_user ON expense_splits (user_id);

CREATE TABLE settlements (
    id UUID PRIMARY KEY,
    group_id UUID NOT NULL,
    paid_by_id UUID NOT NULL,
    paid_to_id UUID NOT NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    status VARCHAR(20) NOT NULL,
    settled_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_settlements_group FOREIGN KEY (group_id) REFERENCES expense_groups (id),
    CONSTRAINT fk_settlements_paid_by FOREIGN KEY (paid_by_id) REFERENCES users (id),
    CONSTRAINT fk_settlements_paid_to FOREIGN KEY (paid_to_id) REFERENCES users (id),
    CONSTRAINT chk_settlements_distinct_users CHECK (paid_by_id <> paid_to_id)
);

CREATE INDEX idx_settlements_group ON settlements (group_id);
CREATE INDEX idx_settlements_paid_by ON settlements (paid_by_id);
CREATE INDEX idx_settlements_paid_to ON settlements (paid_to_id);
CREATE INDEX idx_settlements_status ON settlements (status);

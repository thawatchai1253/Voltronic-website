-- Apply once to databases created before configurable news buttons.
ALTER TABLE news ADD COLUMN buttons TEXT;

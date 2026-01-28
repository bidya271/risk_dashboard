#!/usr/bin/env python3
"""
Threshold Monitor - Python script that checks customer metrics and creates cases
Run this periodically (e.g., every 15 minutes) via cron or scheduler
"""

import sqlite3
import requests
import json
from datetime import datetime, timedelta
import logging
import os

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configuration
CASE_API_URL = "http://localhost:3001/api"
DB_PATH = "backend/cases.db"

# Threshold definitions
THRESHOLDS = {
    "chargeback_rate": {
        "high": 2.0,      # 2%+ = High priority case
        "medium": 1.0,    # 1%+ = Medium priority case
    },
    "refund_rate": {
        "high": 10.0,     # 10%+ refund rate
        "medium": 5.0,    # 5%+ refund rate
    },
    "tpv_spike": {
        "high": 300000,   # TPV > 300k sudden spike
        "medium": 150000, # TPV > 150k spike
    },
    "risk_score": {
        "high": 80,       # Risk score > 80
        "medium": 60,     # Risk score > 60
    }
}

class ThresholdMonitor:
    def __init__(self):
        self.db_path = DB_PATH
        
    def get_db_connection(self):
        """Get database connection"""
        return sqlite3.connect(self.db_path)
    
    def get_customers_to_monitor(self):
        """Get all customers with recent metrics"""
        conn = self.get_db_connection()
        cursor = conn.cursor()
        
        # Get customers updated in last hour or with no existing open cases
        query = """
        SELECT DISTINCT cm.customer_id, cm.tpv, cm.chargeback_rate, cm.refund_rate, cm.risk_score, cm.last_updated
        FROM customer_metrics cm
        WHERE cm.last_updated > datetime('now', '-1 hour')
           OR NOT EXISTS (
               SELECT 1 FROM cases c 
               WHERE c.customer_id = cm.customer_id 
               AND c.status = 'Open'
           )
        """
        
        cursor.execute(query)
        customers = cursor.fetchall()
        conn.close()
        
        return customers
    
    def check_thresholds(self, customer_data):
        """Check if customer breaches any thresholds"""
        customer_id, tpv, chargeback_rate, refund_rate, risk_score, last_updated = customer_data
        breaches = []
        
        # Check chargeback rate
        if chargeback_rate is not None:
            if chargeback_rate >= THRESHOLDS["chargeback_rate"]["high"]:
                breaches.append({
                    "type": "chargeback_rate",
                    "priority": "High",
                    "current_value": chargeback_rate,
                    "threshold_value": THRESHOLDS["chargeback_rate"]["high"],
                    "message": f"Chargeback rate {chargeback_rate}% exceeds {THRESHOLDS['chargeback_rate']['high']}%"
                })
            elif chargeback_rate >= THRESHOLDS["chargeback_rate"]["medium"]:
                breaches.append({
                    "type": "chargeback_rate",
                    "priority": "Medium",
                    "current_value": chargeback_rate,
                    "threshold_value": THRESHOLDS["chargeback_rate"]["medium"],
                    "message": f"Chargeback rate {chargeback_rate}% exceeds {THRESHOLDS['chargeback_rate']['medium']}%"
                })
        
        # Check refund rate
        if refund_rate is not None:
            if refund_rate >= THRESHOLDS["refund_rate"]["high"]:
                breaches.append({
                    "type": "refund_rate",
                    "priority": "High",
                    "current_value": refund_rate,
                    "threshold_value": THRESHOLDS["refund_rate"]["high"],
                    "message": f"Refund rate {refund_rate}% exceeds {THRESHOLDS['refund_rate']['high']}%"
                })
            elif refund_rate >= THRESHOLDS["refund_rate"]["medium"]:
                breaches.append({
                    "type": "refund_rate",
                    "priority": "Medium",
                    "current_value": refund_rate,
                    "threshold_value": THRESHOLDS["refund_rate"]["medium"],
                    "message": f"Refund rate {refund_rate}% exceeds {THRESHOLDS['refund_rate']['medium']}%"
                })
        
        # Check TPV spikes
        if tpv is not None:
            if tpv >= THRESHOLDS["tpv_spike"]["high"]:
                breaches.append({
                    "type": "tpv_spike",
                    "priority": "High",
                    "current_value": tpv,
                    "threshold_value": THRESHOLDS["tpv_spike"]["high"],
                    "message": f"TPV ${tpv:,.0f} exceeds threshold ${THRESHOLDS['tpv_spike']['high']:,.0f}"
                })
            elif tpv >= THRESHOLDS["tpv_spike"]["medium"]:
                breaches.append({
                    "type": "tpv_spike",
                    "priority": "Medium",
                    "current_value": tpv,
                    "threshold_value": THRESHOLDS["tpv_spike"]["medium"],
                    "message": f"TPV ${tpv:,.0f} exceeds threshold ${THRESHOLDS['tpv_spike']['medium']:,.0f}"
                })
        
        # Check risk score
        if risk_score is not None:
            if risk_score >= THRESHOLDS["risk_score"]["high"]:
                breaches.append({
                    "type": "risk_score",
                    "priority": "High",
                    "current_value": risk_score,
                    "threshold_value": THRESHOLDS["risk_score"]["high"],
                    "message": f"Risk score {risk_score} exceeds {THRESHOLDS['risk_score']['high']}"
                })
            elif risk_score >= THRESHOLDS["risk_score"]["medium"]:
                breaches.append({
                    "type": "risk_score",
                    "priority": "Medium",
                    "current_value": risk_score,
                    "threshold_value": THRESHOLDS["risk_score"]["medium"],
                    "message": f"Risk score {risk_score} exceeds {THRESHOLDS['risk_score']['medium']}"
                })
        
        return breaches
    
    def case_exists(self, customer_id, case_type):
        """Check if an open case already exists for this customer and type"""
        conn = self.get_db_connection()
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT id FROM cases 
            WHERE customer_id = ? AND case_type = ? AND status = 'Open'
        """, (customer_id, case_type))
        
        result = cursor.fetchone()
        conn.close()
        
        return result is not None
    
    def create_case(self, customer_id, breach):
        """Create a case via API"""
        if self.case_exists(customer_id, breach["type"]):
            logger.info(f"Case already exists for {customer_id} - {breach['type']}")
            return
        
        # Generate customer name (in real system, fetch from customer DB)
        customer_name = f"Customer {customer_id}"
        
        case_data = {
            "customer_id": customer_id,
            "customer_name": customer_name,
            "case_type": breach["type"],
            "priority": breach["priority"],
            "threshold_breached": breach["message"],
            "current_value": breach["current_value"],
            "threshold_value": breach["threshold_value"],
            "notes": f"Auto-created case: {breach['message']}"
        }
        
        try:
            response = requests.post(f"{CASE_API_URL}/cases", json=case_data)
            if response.status_code == 200:
                logger.info(f"Created case for {customer_id}: {breach['type']} - {breach['priority']}")
            else:
                logger.error(f"Failed to create case: {response.status_code} - {response.text}")
        except requests.exceptions.RequestException as e:
            logger.error(f"Error creating case: {e}")
    
    def run_monitoring(self):
        """Main monitoring loop"""
        logger.info("Starting threshold monitoring...")
        
        customers = self.get_customers_to_monitor()
        logger.info(f"Monitoring {len(customers)} customers")
        
        cases_created = 0
        
        for customer in customers:
            customer_id = customer[0]
            breaches = self.check_thresholds(customer)
            
            if breaches:
                logger.info(f"Customer {customer_id} has {len(breaches)} threshold breaches")
                
                for breach in breaches:
                    self.create_case(customer_id, breach)
                    cases_created += 1
        
        logger.info(f"Monitoring complete. Created {cases_created} new cases.")

def simulate_customer_data():
    """Utility function to create some test data"""
    import random
    
    # Connect to DB
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Create some test customers with varying metrics
    test_customers = [
        ("CUST001", "TechStart Inc", 45000, 1.5, 3.2, 65),    # Medium chargeback
        ("CUST002", "BigCorp Ltd", 320000, 0.8, 2.1, 45),    # High TPV
        ("CUST003", "RiskyBiz Co", 85000, 2.8, 12.5, 85),    # Multiple breaches
        ("CUST004", "GoodClient", 125000, 0.3, 1.8, 25),     # All good
        ("CUST005", "SpikyCo", 280000, 0.9, 8.7, 72),        # TPV + refunds
    ]
    
    for customer_id, name, tpv, cb_rate, rf_rate, risk in test_customers:
        cursor.execute("""
            INSERT OR REPLACE INTO customer_metrics 
            (customer_id, tpv, chargeback_rate, refund_rate, risk_score, last_updated)
            VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        """, (customer_id, tpv, cb_rate, rf_rate, risk))
    
    conn.commit()
    conn.close()
    print("Test customer data created!")

if __name__ == "__main__":
    import sys
    
    if len(sys.argv) > 1 and sys.argv[1] == "--simulate":
        simulate_customer_data()
    else:
        monitor = ThresholdMonitor()
        monitor.run_monitoring()

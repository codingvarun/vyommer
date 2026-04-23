import httpx
import xml.etree.ElementTree as ET
from datetime import datetime
import schemas
import logging

logger = logging.getLogger(__name__)

GDACS_RSS_URL = "https://www.gdacs.org/xml/rss.xml"

# Namespace dictionary for GDACS custom tags
NS = {
    'gdacs': 'http://www.gdacs.org',
    'geo': 'http://www.w3.org/2003/01/geo/wgs84_pos#'
}

async def fetch_global_disasters() -> list[schemas.AlertBase]:
    """Fetches and parses the GDACS RSS feed for global disasters."""
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(GDACS_RSS_URL)
            response.raise_for_status()
            
            root = ET.fromstring(response.text)
            alerts = []
            
            # Find all item elements in the RSS channel
            for item in root.findall('.//item'):
                title = item.find('title')
                desc = item.find('description')
                pub_date = item.find('pubDate')
                link = item.find('link')
                
                # GDACS specific fields
                alert_level = item.find('gdacs:alertlevel', NS)
                event_type = item.find('gdacs:eventtype', NS)
                country = item.find('gdacs:country', NS)
                
                title_text = title.text if title is not None else "Unknown Event"
                desc_text = desc.text if desc is not None else ""
                
                # Determine severity
                severity = schemas.AlertSeverity.UNKNOWN
                level = alert_level.text.lower() if alert_level is not None else ""
                if level == "red":
                    severity = schemas.AlertSeverity.EXTREME
                elif level == "orange":
                    severity = schemas.AlertSeverity.SEVERE
                elif level == "green":
                    severity = schemas.AlertSeverity.MODERATE
                    
                # Skip green/minor alerts to keep feed relevant
                if severity == schemas.AlertSeverity.MODERATE:
                    continue
                    
                alert = schemas.AlertBase(
                    event=f"{event_type.text if event_type is not None else 'Disaster'}: {country.text if country is not None else 'Global'}",
                    headline=title_text,
                    description=desc_text,
                    severity=severity,
                    effective=datetime.now().isoformat(), # Simplification
                    expires=datetime.now().isoformat(),
                    instruction=f"Monitor official sources. Link: {link.text if link is not None else 'N/A'}",
                    identifier=f"GDACS-{title_text.replace(' ', '-')}"
                )
                alerts.append(alert)
                
            return alerts[:10] # Return top 10 most recent severe disasters
            
    except Exception as e:
        logger.error(f"Failed to fetch GDACS feed: {e}")
        return []

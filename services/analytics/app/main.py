from __future__ import annotations
from math import asin, cos, radians, sin, sqrt
from fastapi import FastAPI
from pydantic import BaseModel, Field
app = FastAPI(title="PropertySphere Analytics & Geo Service", version="1.0.0")
class UnitInput(BaseModel):
    monthly_rent: float = Field(ge=0)
    occupied: bool
    maintenance_cost: float = Field(default=0, ge=0)
class PropertyMetricsInput(BaseModel):
    units: list[UnitInput] = Field(min_length=1)
    annual_operating_expenses: float = Field(default=0, ge=0)
    estimated_property_value: float | None = Field(default=None, gt=0)
    outstanding_rent: float = Field(default=0, ge=0)
    monthly_rent_due: float = Field(default=0, ge=0)
class PropertyMetricsOutput(BaseModel):
    total_units: int
    occupied_units: int
    occupancy_rate_percent: float
    monthly_potential_rent: float
    monthly_collected_rent_estimate: float
    annual_gross_rent_estimate: float
    annual_net_operating_income_estimate: float
    gross_rental_yield_percent: float | None
    rent_arrears: float
    maintenance_cost_total: float
    assumptions: list[str]
class GeoPoint(BaseModel):
    id: str
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
class GeoSearchInput(BaseModel):
    origin: GeoPoint
    candidates: list[GeoPoint] = Field(max_length=1000)
    radius_km: float = Field(gt=0, le=500)
class GeoResult(BaseModel):
    id: str
    distance_km: float
class GeoSearchOutput(BaseModel):
    results: list[GeoResult]
    count: int
    radius_km: float
    method: str = "Haversine great-circle distance"
class AreaAnalyticsInput(BaseModel):
    properties: list[GeoPoint] = Field(max_length=10000)
    center_latitude: float = Field(ge=-90, le=90)
    center_longitude: float = Field(ge=-180, le=180)
    radius_km: float = Field(gt=0, le=500)
class AreaAnalyticsOutput(BaseModel):
    matching_properties: int
    total_properties: int
    coverage_percent: float
    radius_km: float
def haversine_km(lat1:float,lon1:float,lat2:float,lon2:float)->float:
    earth_radius_km=6371.0088
    d_lat=radians(lat2-lat1); d_lon=radians(lon2-lon1)
    a=sin(d_lat/2)**2+cos(radians(lat1))*cos(radians(lat2))*sin(d_lon/2)**2
    return 2*earth_radius_km*asin(sqrt(min(1.0,a)))
@app.get("/health")
def health(): return {"status":"ok","service":"propertysphere-analytics"}
@app.post("/analytics/property",response_model=PropertyMetricsOutput)
def property_metrics(payload:PropertyMetricsInput):
    units=payload.units; occupied=[u for u in units if u.occupied]
    potential=sum(u.monthly_rent for u in units); collected=sum(u.monthly_rent for u in occupied)
    annual_gross=potential*12
    annual_net=annual_gross-payload.annual_operating_expenses-sum(u.maintenance_cost for u in units)
    gross_yield=None if payload.estimated_property_value is None else annual_gross/payload.estimated_property_value*100
    return PropertyMetricsOutput(total_units=len(units),occupied_units=len(occupied),occupancy_rate_percent=round(len(occupied)/len(units)*100,2),monthly_potential_rent=round(potential,2),monthly_collected_rent_estimate=round(collected,2),annual_gross_rent_estimate=round(annual_gross,2),annual_net_operating_income_estimate=round(annual_net,2),gross_rental_yield_percent=None if gross_yield is None else round(gross_yield,2),rent_arrears=round(payload.outstanding_rent,2),maintenance_cost_total=round(sum(u.maintenance_cost for u in units),2),assumptions=["Annual gross rent assumes 12 full months at the current unit rents.","Collected rent estimate includes occupied units only and is not a cash ledger.","Net operating income estimate subtracts the supplied annual expenses and unit maintenance costs.","Gross yield uses potential annual rent divided by estimated property value."])
@app.post("/geo/search",response_model=GeoSearchOutput)
def geo_search(payload:GeoSearchInput):
    results=[]
    for point in payload.candidates:
        distance=haversine_km(payload.origin.latitude,payload.origin.longitude,point.latitude,point.longitude)
        if distance<=payload.radius_km: results.append(GeoResult(id=point.id,distance_km=round(distance,3)))
    results.sort(key=lambda item:item.distance_km)
    return GeoSearchOutput(results=results,count=len(results),radius_km=payload.radius_km)
@app.post("/geo/area",response_model=AreaAnalyticsOutput)
def area_analytics(payload:AreaAnalyticsInput):
    matching=sum(haversine_km(payload.center_latitude,payload.center_longitude,p.latitude,p.longitude)<=payload.radius_km for p in payload.properties)
    total=len(payload.properties)
    return AreaAnalyticsOutput(matching_properties=matching,total_properties=total,coverage_percent=round(matching/total*100 if total else 0,2),radius_km=payload.radius_km)

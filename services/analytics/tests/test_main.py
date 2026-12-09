from fastapi.testclient import TestClient
from services.analytics.app.main import app, haversine_km
client = TestClient(app)
def test_health(): assert client.get('/health').json()['status'] == 'ok'
def test_metrics_calculate_occupancy_yield_arrears_and_costs():
    response = client.post('/analytics/property', json={'units':[{'monthly_rent':10000,'occupied':True,'maintenance_cost':1200},{'monthly_rent':15000,'occupied':False,'maintenance_cost':300}],'annual_operating_expenses':12000,'estimated_property_value':2500000,'outstanding_rent':5000})
    assert response.status_code == 200
    body=response.json()
    assert body['occupancy_rate_percent']==50 and body['monthly_collected_rent_estimate']==10000 and body['gross_rental_yield_percent']==12 and body['rent_arrears']==5000 and body['maintenance_cost_total']==1500
def test_geo_search_filters_and_orders_by_distance():
    response=client.post('/geo/search',json={'origin':{'id':'origin','latitude':28.6139,'longitude':77.2090},'candidates':[{'id':'far','latitude':28.7041,'longitude':77.1025},{'id':'near','latitude':28.6200,'longitude':77.2100}],'radius_km':20})
    assert response.status_code==200 and [row['id'] for row in response.json()['results']]==['near','far']
def test_invalid_coordinates_are_rejected():
    response=client.post('/geo/search',json={'origin':{'id':'o','latitude':91,'longitude':0},'candidates':[],'radius_km':10})
    assert response.status_code==422
def test_haversine_zero_and_equator():
    assert haversine_km(0,0,0,0)==0 and 110<haversine_km(0,0,0,1)<112

import requests
import sys
import json
from datetime import datetime

class StreamingAppTester:
    def __init__(self, base_url="https://bingestation-5.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
        
        result = {
            "test": name,
            "status": "PASS" if success else "FAIL",
            "details": details,
            "timestamp": datetime.now().isoformat()
        }
        self.test_results.append(result)
        
        status_icon = "✅" if success else "❌"
        print(f"{status_icon} {name}: {details}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            
            if success:
                try:
                    response_data = response.json()
                    details = f"Status: {response.status_code}"
                    if isinstance(response_data, dict) and 'results' in response_data:
                        details += f", Results: {len(response_data['results'])} items"
                    elif isinstance(response_data, list):
                        details += f", Items: {len(response_data)}"
                except:
                    details = f"Status: {response.status_code}"
            else:
                details = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_data = response.json()
                    if 'detail' in error_data:
                        details += f" - {error_data['detail']}"
                except:
                    details += f" - {response.text[:100]}"

            self.log_test(name, success, details)
            return success, response.json() if success else {}

        except Exception as e:
            self.log_test(name, False, f"Error: {str(e)}")
            return False, {}

    def test_auth_register(self):
        """Test user registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        user_data = {
            "email": f"test_user_{timestamp}@example.com",
            "password": "TestPass123!",
            "name": f"Test User {timestamp}"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=user_data
        )
        
        if success and 'token' in response and 'user' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            return True, user_data
        return False, user_data

    def test_auth_login(self, user_data):
        """Test user login"""
        login_data = {
            "email": user_data["email"],
            "password": user_data["password"]
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            return True
        return False

    def test_auth_me(self):
        """Test get current user"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_movies_endpoints(self):
        """Test movie-related endpoints"""
        endpoints = [
            ("Get Trending Movies", "movies/trending"),
            ("Get Popular Movies", "movies/popular")
        ]
        
        results = []
        for name, endpoint in endpoints:
            success, response = self.run_test(name, "GET", endpoint, 200)
            results.append(success)
        
        return all(results)

    def test_series_endpoints(self):
        """Test series-related endpoints"""
        endpoints = [
            ("Get Trending Series", "series/trending"),
            ("Get Popular Series", "series/popular")
        ]
        
        results = []
        for name, endpoint in endpoints:
            success, response = self.run_test(name, "GET", endpoint, 200)
            results.append(success)
        
        return all(results)

    def test_anime_endpoints(self):
        """Test anime-related endpoints"""
        endpoints = [
            ("Get Top Anime", "anime/top"),
            ("Get Seasonal Anime", "anime/seasonal")
        ]
        
        results = []
        for name, endpoint in endpoints:
            success, response = self.run_test(name, "GET", endpoint, 200)
            results.append(success)
        
        return all(results)

    def test_watchlist_operations(self):
        """Test watchlist CRUD operations"""
        # Test empty watchlist
        success, response = self.run_test(
            "Get Empty Watchlist",
            "GET",
            "watchlist",
            200
        )
        
        if not success:
            return False

        # Add item to watchlist
        watchlist_item = {
            "content_id": "12345",
            "content_type": "movie",
            "title": "Test Movie",
            "poster_path": "/test-poster.jpg"
        }
        
        success, response = self.run_test(
            "Add to Watchlist",
            "POST",
            "watchlist",
            200,
            data=watchlist_item
        )
        
        if not success:
            return False

        # Get watchlist with item
        success, response = self.run_test(
            "Get Watchlist with Items",
            "GET",
            "watchlist",
            200
        )
        
        if not success:
            return False

        # Check if item is in watchlist
        success, response = self.run_test(
            "Check Item in Watchlist",
            "GET",
            f"watchlist/check/{watchlist_item['content_id']}?content_type={watchlist_item['content_type']}",
            200
        )
        
        if not success:
            return False

        # Remove from watchlist
        success, response = self.run_test(
            "Remove from Watchlist",
            "DELETE",
            f"watchlist/{watchlist_item['content_id']}?content_type={watchlist_item['content_type']}",
            200
        )
        
        return success

    def test_search_functionality(self):
        """Test search endpoint"""
        success, response = self.run_test(
            "Search Content",
            "GET",
            "search?query=test&type=all",
            200
        )
        return success

    def run_all_tests(self):
        """Run comprehensive test suite"""
        print("🚀 Starting Streaming App Backend Tests")
        print("=" * 50)
        
        # Test authentication flow
        print("\n📝 Testing Authentication...")
        reg_success, user_data = self.test_auth_register()
        if not reg_success:
            print("❌ Registration failed, stopping tests")
            return False
            
        login_success = self.test_auth_login(user_data)
        if not login_success:
            print("❌ Login failed, stopping tests")
            return False
            
        me_success = self.test_auth_me()
        if not me_success:
            print("❌ Get user failed")
            return False

        # Test content endpoints
        print("\n🎬 Testing Content Endpoints...")
        movies_success = self.test_movies_endpoints()
        series_success = self.test_series_endpoints()
        anime_success = self.test_anime_endpoints()
        
        # Test watchlist functionality
        print("\n📚 Testing Watchlist...")
        watchlist_success = self.test_watchlist_operations()
        
        # Test search
        print("\n🔍 Testing Search...")
        search_success = self.test_search_functionality()

        # Print summary
        print("\n" + "=" * 50)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print("⚠️  Some tests failed")
            failed_tests = [t for t in self.test_results if t['status'] == 'FAIL']
            print("\nFailed tests:")
            for test in failed_tests:
                print(f"  - {test['test']}: {test['details']}")
            return False

def main():
    tester = StreamingAppTester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/test_reports/backend_test_results.json', 'w') as f:
        json.dump({
            'summary': {
                'total_tests': tester.tests_run,
                'passed_tests': tester.tests_passed,
                'success_rate': f"{(tester.tests_passed/tester.tests_run*100):.1f}%" if tester.tests_run > 0 else "0%",
                'timestamp': datetime.now().isoformat()
            },
            'detailed_results': tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())
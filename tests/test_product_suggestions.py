import sqlite3
import unittest
from unittest.mock import patch

import db


class ProductSuggestionTests(unittest.TestCase):
    def setUp(self):
        self.connection = sqlite3.connect(':memory:')
        self.connection.execute(
            '''
            CREATE TABLE products (
                productId TEXT, productName TEXT, genericName TEXT, barcode TEXT,
                productCategory TEXT, productCostPrice REAL, productSalePrice REAL,
                productQuantity INTEGER, units TEXT, productSerialNumber TEXT,
                unitType TEXT, isSplittable INTEGER, tabletsPerStrip INTEGER,
                stripPrice REAL, tabletPrice REAL, stripCostPrice REAL,
                isActive INTEGER DEFAULT 1, isDeleted INTEGER DEFAULT 0
            )
            '''
        )
        self.api_patch = patch.object(
            db.kutils.db,
            'Api',
            side_effect=lambda *args, **kwargs: self._api()
        )
        self.config_patch = patch.object(
            db.kutils.config,
            'getValue',
            side_effect=lambda key: ':memory:' if key.endswith('dbPath') else {}
        )
        self.api_patch.start()
        self.config_patch.start()

        class ProductDatabase:
            def __init__(inner_self):
                inner_self.cursor = self.connection.cursor()

            def __enter__(inner_self):
                return inner_self

            def __exit__(inner_self, exc_type, exc_value, traceback):
                self.connection.commit()

        self.ProductDatabase = ProductDatabase
        db._create_product_search_index(self._api())
        self.connection.executemany(
            'INSERT INTO products VALUES (' + ','.join('?' for _ in range(18)) + ')',
            [
                ('1', 'Panadol', 'Paracetamol', '12345678', 'Analgesic', 1, 2, 20, 'Tablets', 'SKU-01', 'single', 0, 0, 0, 0, 0, 1, 0),
                ('2', 'Panadol Extra', 'Paracetamol', '23456789', 'Analgesic', 1, 3, 10, 'Tablets', 'SKU-02', 'strip', 1, 10, 25, 3, 10, 1, 0),
                ('3', 'Other Brand', 'Paracetamol', '34567890', 'Analgesic', 1, 4, 5, 'Tablets', 'SKU-03', 'single', 0, 0, 0, 0, 0, 1, 0),
                ('4', 'Panadol Inactive', 'Paracetamol', '45678901', 'Analgesic', 1, 4, 5, 'Tablets', 'SKU-04', 'single', 0, 0, 0, 0, 0, 0, 0),
            ]
        )

    def tearDown(self):
        self.api_patch.stop()
        self.config_patch.stop()
        self.connection.close()

    def _api(self):
        return self.ProductDatabase()

    def _names(self, query):
        return [product['productName'] for product in db.fetchProductSuggestions(query)['log']]

    def test_substring_matching_and_prefix_ranking(self):
        self.assertEqual(self._names('pa')[:3], ['Panadol', 'Panadol Extra', 'Other Brand'])
        self.assertEqual(self._names('cetamol'), ['Other Brand', 'Panadol', 'Panadol Extra'])
        self.assertEqual(self._names('pana dol'), ['Panadol', 'Panadol Extra'])
        self.assertEqual(self._names('panadol extra'), ['Panadol Extra'])

    def test_barcode_sku_and_inactive_products(self):
        self.assertEqual(self._names('12345678'), ['Panadol'])
        self.assertEqual(self._names('sku-02'), ['Panadol Extra'])
        self.assertNotIn('Panadol Inactive', self._names('panadol'))

    def test_search_index_tracks_product_updates_and_deletes(self):
        self.connection.execute(
            "UPDATE products SET productName='Panadol Advance' WHERE productId='1'"
        )
        self.assertEqual(self._names('advance'), ['Panadol Advance'])

        self.connection.execute("DELETE FROM products WHERE productId='2'")
        self.assertEqual(self._names('23456789'), [])

    def test_database_initialization_runs_once(self):
        database_key = ':memory:'
        db._PRODUCT_SEARCH_INDEX_DATABASES.discard(database_key)
        try:
            with patch.object(db, 'createTables', return_value={'status': True}) as create_tables:
                db.ensureProductSearchIndex()
                db.ensureProductSearchIndex()
                create_tables.assert_called_once_with()
        finally:
            db._PRODUCT_SEARCH_INDEX_DATABASES.discard(database_key)


if __name__ == '__main__':
    unittest.main()

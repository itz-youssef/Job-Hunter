import importlib.util, pathlib, unittest, csv, io
spec=importlib.util.spec_from_file_location("importer",pathlib.Path(__file__).parents[1]/"scripts/import-occupational-sources.py")
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
def data(conflict=False):
    f=io.StringIO();w=csv.writer(f);w.writerow(["conceptUri","preferredLabel","altLabels","status"])
    for i in range(3039):
        w.writerow(["http://data.europa.eu/esco/occupation/"+str(i),"occupation "+str(i),"one\ntwo\nthree\nfour","released"])
    w.writerow(["https://data.europa.eu/esco/occupation/1","conflict" if conflict else "occupation 1","five","released"])
    w.writerow(["http://data.europa.eu/esco/occupation/obsolete","","","obsolete"])
    w.writerow(["","","",""])
    return f.getvalue().encode()
class Esco(unittest.TestCase):
    def test_merge_same_uri(self):
        result=m.esco(data())
        self.assertEqual(len(result),3039)
        self.assertIn("five",result[1]["aliases"])
    def test_conflicting_labels_fail(self):
        with self.assertRaisesRegex(ValueError,"Conflicting active"):
            m.esco(data(True))

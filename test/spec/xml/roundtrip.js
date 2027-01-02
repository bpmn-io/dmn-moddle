import process from 'node:process';

import { validateXML } from 'xsd-schema-validator';

import {
  createModdle,
  readFile
} from '../../helper.js';

import { expect } from 'chai';

const xsd = 'resources/dmn/xsd/DMN13.xsd';


describe('dmn-moddle - roundtrip', function() {

  this.timeout(30000);


  describe('dmn', function() {

    it('dmn:Decision', roundtrip('test/fixtures/dmn/dmn/decision.dmn'));


    it('dmn:InputData', roundtrip('test/fixtures/dmn/dmn/input-data.dmn'));


    it('dmn:Context', roundtrip('test/fixtures/dmn/dmn/context.dmn'));


    it('dmn:Import', roundtrip('test/fixtures/dmn/dmn/definitions-import.dmn'));

  });


  describe('di', function() {

    it('dmn:Decision + DI', roundtrip('test/fixtures/dmn/dmndi/decision.dmn'));


    it('dmn:InputData + DI', roundtrip('test/fixtures/dmn/dmndi/input-data.dmn'));


    it('dmn:TextAnnotation + DI', roundtrip('test/fixtures/dmn/dmndi/text-annotation.dmn'));


    it('with Label', roundtrip('test/fixtures/dmn/dmndi/label.dmn', function(definitions) {
      const { diagrams, styles } = definitions.dmnDI;
      const { diagramElements } = diagrams[0];

      expect(diagramElements).to.have.length(3);
      expect(styles).to.have.length(1);

      for (const element of diagramElements) {
        expect(element.label.sharedStyle).to.equal(styles[0]);
      }
    }));


    it('with Size', roundtrip('test/fixtures/dmn/dmndi/size.dmn'));


    it('with local and shared styles', roundtrip('test/fixtures/dmn/dmndi/style.dmn', function(definitions) {
      const { diagrams, styles } = definitions.dmnDI;
      const [ shape ] = diagrams[0].diagramElements;

      expect(shape.sharedStyle).to.equal(styles[0]);
      expect(shape.sharedStyle.fontBold).to.equal(true);
      expect(shape.localStyle.fontSize).to.equal(12.5);
      expect(shape.localStyle.fillColor).to.include({ red: 255, green: 128, blue: 0 });
      expect(shape.localStyle.strokeColor).to.include({ red: 0, green: 0, blue: 0 });
      expect(shape.localStyle.fontColor).to.include({ red: 64, green: 64, blue: 64 });
    }));


    it('with di:Extension', roundtrip('test/fixtures/dmn/dmndi/extension.dmn'));

  });


  describe('biodi', function() {

    it('biodi', roundtrip('test/fixtures/dmn/biodi/biodi.dmn'));

  });

});


// helpers ////////////////

function roundtrip(fileName, check) {
  return async function() {
    const moddle = createModdle();

    const {
      rootElement: definitions,
      warnings
    } = await moddle.fromXML(readFile(fileName), 'dmn:Definitions');

    if (process.env.VERBOSE && warnings.length > 0) {
      console.log('import warnings', warnings);
    }

    expect(warnings).to.be.empty;

    const { xml } = await moddle.toXML(definitions, { format: true });

    await validateXML(xml, xsd);

    if (check) {
      const { rootElement, warnings } = await moddle.fromXML(xml, 'dmn:Definitions');

      expect(warnings).to.be.empty;
      check(rootElement);
    }
  };
}

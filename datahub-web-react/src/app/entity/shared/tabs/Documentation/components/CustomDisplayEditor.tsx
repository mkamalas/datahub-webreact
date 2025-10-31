import { Editor } from './editor/Editor';
import { Divider } from 'antd';
import styled from 'styled-components/macro';
import { isJsonString } from '../../../../../dataforge/shared';

// Styled component for title
const Title = styled.p`
    color: rgba(0, 0, 0, 0.85);
    font-size: 20px;
    font-family: 'Graphik UHG';
    font-style: normal;
    font-weight: bold;
    margin: 0px !important;
    line-height: 28px;
    text-align: left;
    height: 14px;
    padding-left: 30px;
`;

// Type for item properties
type CustomItemProps ={
    title: string;
}

// Function to extract a section from a JSON string
const extractSection = (jsonString, title) => {
    if(!isJsonString(jsonString)){
        return "";
    }
    const newStr = JSON.parse(jsonString);
    return newStr.sections[title];
}

// Type for display item properties
type CustomDisplayItemProps = {
    title: string;
    consolidatedValue: string;
};

// Component to display a single item
const CustomDisplayItem = (props: CustomDisplayItemProps) :JSX.Element => {
    const { title, consolidatedValue } = props;
    const itemValue = extractSection(consolidatedValue, title);

    return (
        <>
            <div style={{ width: '800px', height: '45px' }}>
                <div style={{ height: 'fit-content' }}>
                    <div className="custom-form-element-title-multi" style={{justifyContent: 'space-between' , width: '700px'}}>
                        <Title>{title}</Title>
                    </div>
                </div>
            </div>
            <Divider style={{margin: '0px'}}/>
            <div style={!itemValue? {height: '0px'} : {height: 'fit-content' , minHeight: '10px', maxWidth: '920px'} }>
                <Editor content= {itemValue} readOnly= {true}/>
            </div>
        </>
    );
};

// Type for display editor properties
interface CustomDisplayEditorProps {
    itemProps: Array<CustomItemProps>;
    consolidatedValue: string; //Full json
};

// Component to display multiple items
export const CustomDisplayEditor = ({itemProps, consolidatedValue}: CustomDisplayEditorProps) => {
    return (
        <>
        {consolidatedValue && itemProps.map((itemProp) => (
            <CustomDisplayItem 
                title={itemProp.title} 
                consolidatedValue={consolidatedValue}
            />
        ))}
        </>
    );
};
import styled from 'styled-components';

const SectionHeader = styled.p`
    font-family: Graphik UHG;
    font-size: 20px;
    font-weight: bold;
    line-height: 28px;
    text-align: left;
    color: rgba(0, 0, 0, 0.85);
    padding-left: 0px !important;
    margin-bottom: 0px !important;
    padding-top: 40px;
`;

export const SummarySection = ({ title, paddingCustom }) => {
    return (
        <div className="summary-section">
            <SectionHeader style={{paddingTop: paddingCustom}}>{title}</SectionHeader>
        </div>
    );
};

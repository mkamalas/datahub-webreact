import './MeshCertScore.less';

import { CheckOutlined, MinusOutlined } from '@ant-design/icons';
import { Table } from 'antd';
import styled from 'styled-components';
import RenderStarRate from './RenderStarRate';

const TableContainer = styled.div`
    width: 100%;
    height: 100%;
`;

interface RuleResult {
    rule: {
        category: string;
        qualityScore: string;
        urn: string;
        description: string;
    };
    ruleResult: string;
}

interface DropdownTableProps {
    certData: {
        ruleResults: RuleResult[];
    };
    category: string;
}

const renderDescAsHTML = (text: string): JSX.Element => {
    if (!text) {
        return <span />;
    }

    // Render HTML content directly
    return <span dangerouslySetInnerHTML={{ __html: text }} />;
};

export const DropdownTable = ({ certData, category }: DropdownTableProps) => {
    const ruleResults = certData?.ruleResults;

    const calculateRowSpan = (length: number, firstIndex: boolean) => (firstIndex ? length : 0);

    const rulesData = ruleResults
        ?.filter((result) => result.rule.category === category && result.rule.qualityScore !== 'Legacy') // Exclude Legacy entries
        ?.sort((a, b) => {
            if (a.rule.qualityScore === b.rule.qualityScore) {
                return a.rule.urn.localeCompare(b.rule.urn);
            }
            return a.rule.qualityScore.localeCompare(b.rule.qualityScore);
        });

    const data = rulesData?.map((result, index) => {
        const isFirstIndex =
            index === 0 || result.rule.qualityScore !== rulesData[index - 1].rule.qualityScore;
        const sameQualityScoreCount = isFirstIndex
            ? rulesData.filter((r) => r.rule.qualityScore === result.rule.qualityScore).length
            : 0;

        const ruleResultsScoreValue = result.rule.qualityScore;
        const ruleResult =
            rulesData.filter(
                (r) =>
                    r.rule.qualityScore === result.rule.qualityScore &&
                    r.ruleResult === 'FAILURE',
            ).length > 0
                ? 'FAILURE'
                : 'SUCCESS';

        return {
            key: index + 1,
            rowSpan: calculateRowSpan(sameQualityScoreCount, isFirstIndex),
            score: <RenderStarRate value={ruleResultsScoreValue} ruleResult={ruleResult} />,
            met_notmet:
                result.rule.urn === 'urn:li:optumCertificationRule:mesh-enablement-4-star-rule0' ? (
                    ''
                ) : (
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            {result.ruleResult === 'SUCCESS' ? <CheckOutlined /> : <MinusOutlined />}
                            {result.ruleResult === 'SUCCESS' ? 'Met' : 'Not met'}
                        </div>
                    </div>
                ),
            criteria: renderDescAsHTML(result.rule.description),
        };
    });

    const columns = [
        {
            title: 'Score',
            dataIndex: 'score',
            width: 200,
            onCell: (record: any) => ({ rowSpan: record?.rowSpan || 0 }),
        },
        {
            title: 'Met/Not met',
            dataIndex: 'met_notmet',
            width: 180,
        },
        {
            title: 'Criteria',
            dataIndex: 'criteria',
        },
    ];

    return (
        <TableContainer>
            <Table columns={columns} dataSource={data} pagination={false} bordered />
        </TableContainer>
    );
};
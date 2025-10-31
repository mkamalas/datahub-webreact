import React, { useEffect, useState } from 'react';
import { Button, Card, Typography } from 'antd';
import '../../../DataForge.less';
import { useHistory } from 'react-router';
import { RightOutlined } from '@ant-design/icons';
import { useGetEntityCountsQuery } from '../../../graphql/app.generated';
import { EntityType } from '../../../types.generated';
import logo from '../../../images/GoDigital.svg';

export const GlossaryCard = (): JSX.Element => {
    const history = useHistory();
    const btnLink = '/glossary';
    const [skipCount, setSkipCount] = useState(false);
    const [glossaryCount, setGlossaryCount] = useState(0);
    const handleClick = (url, target) => {
        if (target) window.open(url);
        else history.push(url);
    };

    const { data: glossaryData, loading: loadingGlossaryCount } = useGetEntityCountsQuery({
        variables: {
            input: {
                types: [EntityType.GlossaryTerm],
            },
        },
        skip: skipCount, // Skip the call when the count has been fetched once
    });

    useEffect(() => {
        if (glossaryData && !loadingGlossaryCount) {
            const currentGlossaryCount =
                glossaryData?.getEntityCounts?.counts
                    ?.flatMap((elementCount) => elementCount.count)
                    .reduce((a, b) => a + b, 0) || 0;
            setGlossaryCount(currentGlossaryCount);
            setSkipCount(true);
        }
    }, [glossaryData]);

    const title = (
        <div className="glossariesHeader">
            <div className="img-container">
                <img src={logo} alt="glossaries" />
            </div>
            {glossaryCount.toLocaleString()} Glossary Terms
        </div>
    );
    return (
        <>
            <Card
                className="glossarySection"
                title="Glossary"
                bordered={false}
                headStyle={{ border: '0px', paddingTop: '12px' }}
                bodyStyle={{ width: '286px' }}
                style={{
                    minWidth: '286px',
                    maxWidth: '286px',
                }}
            >
                <Card.Meta
                    title={title}
                    description={
                        <Typography.Paragraph
                            ellipsis={{
                                rows: 10,
                                tooltip: <>Glossary</>,
                            }}
                        >
                            Terms that define the key characteristics of the datasets & data products within the catalog
                        </Typography.Paragraph>
                    }
                />
                <div style={{ marginTop: '18px' }}>
                    <Button type="link" onClick={() => handleClick(btnLink, '')}>
                        Explore Glossary <RightOutlined />
                    </Button>
                </div>
            </Card>
        </>
    );
};
